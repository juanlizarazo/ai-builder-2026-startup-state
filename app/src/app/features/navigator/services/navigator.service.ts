import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, setDoc, getDoc, serverTimestamp } from '@angular/fire/firestore';
import { Functions, httpsCallable } from '@angular/fire/functions';

export interface IIntakeData {
  stage: string;
  industries: string[];
  county: string;
  needs: string[];
  urgency: string;
}

export interface ISessionWithResources {
  session: StartupState.Firestore.Session.IFounderSession & { id: string };
  resources: Map<string, StartupState.Firestore.Resource.IResource & { id: string }>;
}

@Injectable({ providedIn: 'root' })
export class NavigatorService {
  private readonly _auth = inject(Auth);
  private readonly _firestore = inject(Firestore);
  private readonly _functions = inject(Functions);

  public async saveProfile(data: IIntakeData): Promise<string> {
    const uid = this._auth.currentUser?.uid;

    if (!uid) {
      throw new Error('Must be signed in to save profile');
    }

    const profileRef = doc(this._firestore, 'profiles', uid);

    await setDoc(profileRef, {
      uid,
      kind: 'founder',
      ...data,
      updatedAt: serverTimestamp()
    });

    return uid;
  }

  public async recommend(profileId: string): Promise<StartupState.API.Recommend.IResponse> {
    const callable = httpsCallable<
      StartupState.API.Recommend.IRequest,
      StartupState.API.Recommend.IResponse
    >(this._functions, 'recommend');

    const result = await callable({ profileId });

    return result.data;
  }

  public async getSession(sessionId: string): Promise<StartupState.Firestore.Session.ISession & { id: string }> {
    const sessionRef = doc(this._firestore, 'sessions', sessionId);
    const sessionSnap = await getDoc(sessionRef);

    if (!sessionSnap.exists()) {
      throw new Error('Session not found');
    }

    return {
      id: sessionSnap.id,
      ...(sessionSnap.data() as StartupState.Firestore.Session.ISession)
    };
  }

  public async getSessionWithResources(sessionId: string): Promise<ISessionWithResources> {
    const sessionRef = doc(this._firestore, 'sessions', sessionId);
    const sessionSnap = await getDoc(sessionRef);

    if (!sessionSnap.exists()) {
      throw new Error('Session not found');
    }

    const session = {
      id: sessionSnap.id,
      ...(sessionSnap.data() as StartupState.Firestore.Session.IFounderSession)
    };

    const resourceIds = session.recommendations.map((rec) => rec.resourceId);
    const resourceMap = new Map<string, StartupState.Firestore.Resource.IResource & { id: string }>();

    await Promise.all(
      resourceIds.map(async (resourceId) => {
        const resourceRef = doc(this._firestore, 'resources', resourceId);
        const resourceSnap = await getDoc(resourceRef);

        if (resourceSnap.exists()) {
          resourceMap.set(resourceId, {
            id: resourceSnap.id,
            ...(resourceSnap.data() as StartupState.Firestore.Resource.IResource)
          });
        }
      })
    );

    return { session, resources: resourceMap };
  }
}
