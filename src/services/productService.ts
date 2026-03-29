// Product service functions
import { 
  collection, 
  DocumentData,
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot,
  QueryDocumentSnapshot,
  serverTimestamp,
  query,
  orderBy
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product } from '../types';

const toNumber = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const mapProductFromDoc = (docSnap: QueryDocumentSnapshot<DocumentData>): Product => {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    price: toNumber(data.price, 0),
    stock: toNumber(data.stock, 0),
    createdAt: data.createdAt?.toDate() || new Date(),
  } as Product;
};

export const getProducts = async (): Promise<Product[]> => {
  try {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(mapProductFromDoc);
  } catch (error) {
    console.error('Error getting products:', error);
    throw error;
  }
};

export const getProduct = async (productId: string): Promise<Product | null> => {
  try {
    const docRef = doc(db, 'products', productId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return mapProductFromDoc(docSnap);
    }
    return null;
  } catch (error) {
    console.error('Error getting product:', error);
    throw error;
  }
};

export const addProduct = async (productData: Omit<Product, 'id' | 'createdAt'>) => {
  try {
    const docRef = await addDoc(collection(db, 'products'), {
      ...productData,
      price: toNumber(productData.price, 0),
      stock: toNumber(productData.stock, 0),
      createdAt: serverTimestamp(),
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding product:', error);
    throw error;
  }
};

export const updateProduct = async (productId: string, productData: Partial<Product>) => {
  try {
    const docRef = doc(db, 'products', productId);
    const normalizedData = {
      ...productData,
      ...(productData.price !== undefined ? { price: toNumber(productData.price, 0) } : {}),
      ...(productData.stock !== undefined ? { stock: toNumber(productData.stock, 0) } : {}),
    };
    await updateDoc(docRef, normalizedData);
    return { success: true };
  } catch (error) {
    console.error('Error updating product:', error);
    throw error;
  }
};

export const deleteProduct = async (productId: string) => {
  try {
    await deleteDoc(doc(db, 'products', productId));
    return { success: true };
  } catch (error) {
    console.error('Error deleting product:', error);
    throw error;
  }
};

export const subscribeToProducts = (
  callback: (products: Product[]) => void,
  onError?: (error: Error) => void
) => {
  const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const products = snapshot.docs.map(mapProductFromDoc);
      callback(products);
    },
    (error) => {
      console.error('Error subscribing to products:', error);
      onError?.(error as Error);
    }
  );
};