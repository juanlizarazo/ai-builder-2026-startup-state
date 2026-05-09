import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  orderBy,
  query,
  where
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

type IResource = StartupState.Firestore.Resource.IResource;

export interface IResourceRecord extends IResource {
  id: string;
}

@Injectable({ providedIn: 'root' })
export class ResourceService {
  private readonly _firestore = inject(Firestore);

  public listPublishedResources(): Observable<IResourceRecord[]> {
    const resourcesRef = collection(this._firestore, 'resources');
    const resourcesQuery = query(
      resourcesRef,
      where('status', '==', 'published'),
      orderBy('title')
    );

    return collectionData(resourcesQuery, { idField: 'id' }).pipe(
      map((docs) => docs as IResourceRecord[])
    );
  }
}
