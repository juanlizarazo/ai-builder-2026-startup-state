import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, serverTimestamp, setDoc } from '@angular/fire/firestore';
import { Functions, httpsCallable } from '@angular/fire/functions';

export interface IInvestorIntakeData {
  sectors: string[];
  stages: string[];
  geoCounties: string[];
  checkSize: string;
  lookingFor: string[];
}

@Injectable({ providedIn: 'root' })
export class ExploreService {
  private readonly _auth = inject(Auth);
  private readonly _firestore = inject(Firestore);
  private readonly _functions = inject(Functions);

  public async saveInvestorProfile(data: IInvestorIntakeData): Promise<string> {
    const uid = this._auth.currentUser?.uid;

    if (!uid) {
      throw new Error('Must be signed in to save profile');
    }

    const profileRef = doc(this._firestore, 'profiles', uid);

    await setDoc(profileRef, {
      uid,
      kind: 'investor',
      ...data,
      updatedAt: serverTimestamp()
    });

    return uid;
  }

  public async recommendCompanies(profileId: string): Promise<StartupState.API.RecommendCompanies.IResponse> {
    const callable = httpsCallable<
      StartupState.API.RecommendCompanies.IRequest,
      StartupState.API.RecommendCompanies.IResponse
    >(this._functions, 'recommendCompanies');

    const result = await callable({ profileId });

    return result.data;
  }
}
