import { Injectable, inject } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';
import {
  Storage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll
} from '@angular/fire/storage';
import { Observable } from 'rxjs';

type IRequestClaimRequest = StartupState.API.RequestCompanyClaim.IRequest;
type IRequestClaimResponse = StartupState.API.RequestCompanyClaim.IResponse;
type IVerifyClaimRequest = StartupState.API.VerifyCompanyClaim.IRequest;
type IVerifyClaimResponse = StartupState.API.VerifyCompanyClaim.IResponse;
type IUpdateProfileRequest = StartupState.API.UpdateCompanyProfile.IRequest;
type IUpdateProfileResponse = StartupState.API.UpdateCompanyProfile.IResponse;

export interface IUploadProgress {
  progress: number;
  downloadUrl?: string;
}

@Injectable({ providedIn: 'root' })
export class ClaimService {
  private readonly _functions = inject(Functions);
  private readonly _storage = inject(Storage);

  public async requestClaim(data: IRequestClaimRequest): Promise<IRequestClaimResponse> {
    const fn = httpsCallable<IRequestClaimRequest, IRequestClaimResponse>(
      this._functions,
      'requestCompanyClaim'
    );
    const result = await fn(data);

    return result.data;
  }

  public async verifyClaim(token: string): Promise<IVerifyClaimResponse> {
    const fn = httpsCallable<IVerifyClaimRequest, IVerifyClaimResponse>(
      this._functions,
      'verifyCompanyClaim'
    );
    const result = await fn({ token });

    return result.data;
  }

  public async updateCompanyProfile(data: IUpdateProfileRequest): Promise<IUpdateProfileResponse> {
    const fn = httpsCallable<IUpdateProfileRequest, IUpdateProfileResponse>(
      this._functions,
      'updateCompanyProfile'
    );
    const result = await fn(data);

    return result.data;
  }

  public uploadPhoto(companyId: string, file: File): Observable<IUploadProgress> {
    const storagePath = `companies/${companyId}/photos/${Date.now()}_${file.name}`;
    const storageRef = ref(this._storage, storagePath);
    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Observable((observer) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          observer.next({ progress });
        },
        (error) => observer.error(error),
        async () => {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          observer.next({ progress: 100, downloadUrl });
          observer.complete();
        }
      );
    });
  }

  public async deletePhoto(downloadUrl: string): Promise<void> {
    const storageRef = ref(this._storage, downloadUrl);

    await deleteObject(storageRef);
  }

  public async listPhotos(companyId: string): Promise<string[]> {
    const photosRef = ref(this._storage, `companies/${companyId}/photos`);
    const result = await listAll(photosRef);
    const urls = await Promise.all(result.items.map((item) => getDownloadURL(item)));

    return urls;
  }
}
