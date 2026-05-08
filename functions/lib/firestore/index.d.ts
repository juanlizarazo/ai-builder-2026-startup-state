import { Timestamp, FieldValue } from '@google-cloud/firestore';

declare namespace StartupState.Firestore {

  namespace User {
    export interface IUserProfile {
      id?: string;
      email: string;
      displayName?: string;
      createdAt: Timestamp | FieldValue;
    }
  }

}
