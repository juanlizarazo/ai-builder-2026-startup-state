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
import { Functions, httpsCallable } from '@angular/fire/functions';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';


export type ClaimStatus = 'pending' | 'pending_review' | 'approved' | 'rejected';

export interface IAdminClaim {
  id: string;
  uid: string;
  companyId: string;
  claimerName: string;
  claimerRole: string;
  claimerEmail: string;
  status: ClaimStatus;
  pendingReviewReason?: string;
  createdAt: unknown;
  reviewedAt?: unknown;
}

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
  private readonly _functions = inject(Functions);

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

  public listPendingClaims(): Observable<IAdminClaim[]> {
    const claimsRef = collection(this._firestore, 'claims');
    const claimsQuery = query(
      claimsRef,
      where('status', '==', 'pending_review'),
      orderBy('createdAt', 'desc')
    );

    return collectionData(claimsQuery, { idField: 'id' }).pipe(
      map((docs) => docs as IAdminClaim[])
    );
  }

  public async approveClaim(claimId: string): Promise<void> {
    const fn = httpsCallable<
      StartupState.API.ApproveClaim.IRequest,
      StartupState.API.ApproveClaim.IResponse
    >(this._functions, 'approveClaim');

    await fn({ claimId });
  }

  public async rejectClaim(claimId: string): Promise<void> {
    const fn = httpsCallable<
      StartupState.API.RejectClaim.IRequest,
      StartupState.API.RejectClaim.IResponse
    >(this._functions, 'rejectClaim');

    await fn({ claimId });
  }
}
