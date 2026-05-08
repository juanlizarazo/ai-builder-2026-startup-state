import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  getDoc,
  addDoc,
  setDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where,
  orderBy
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export type ResourceStatus = 'draft' | 'published';

export interface IResourceFormData {
  title: string;
  description: string;
  link: string;
  email: string;
  industries: string[];
  locations: string[];
  communities: string[];
  stage: string;
  needs: string[];
  status: ResourceStatus;
}

export interface IAdminResource extends IResourceFormData {
  id: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly _firestore = inject(Firestore);

  public listResources(statusFilter?: ResourceStatus): Observable<IAdminResource[]> {
    const resourcesRef = collection(this._firestore, 'resources');
    const resourceQuery = statusFilter
      ? query(resourcesRef, where('status', '==', statusFilter), orderBy('title'))
      : query(resourcesRef, orderBy('title'));

    return collectionData(resourceQuery, { idField: 'id' }).pipe(
      map((docs) => docs as IAdminResource[])
    );
  }

  public async getResource(id: string): Promise<IAdminResource> {
    const resourceRef = doc(this._firestore, 'resources', id);
    const snap = await getDoc(resourceRef);

    if (!snap.exists()) {
      throw new Error('Resource not found');
    }

    return { id: snap.id, ...(snap.data() as Omit<IAdminResource, 'id'>) };
  }

  public async createResource(data: IResourceFormData): Promise<string> {
    const resourcesRef = collection(this._firestore, 'resources');
    const docRef = await addDoc(resourcesRef, {
      ...data,
      embedding: [],
      topics: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    return docRef.id;
  }

  public async updateResource(id: string, data: IResourceFormData): Promise<void> {
    const resourceRef = doc(this._firestore, 'resources', id);

    await setDoc(
      resourceRef,
      { ...data, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }

  public async deleteResource(id: string): Promise<void> {
    const resourceRef = doc(this._firestore, 'resources', id);

    await deleteDoc(resourceRef);
  }
}
