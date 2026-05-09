import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  getDoc,
  orderBy,
  query
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

type ICompany = StartupState.Firestore.Company.ICompany;

export interface ICompanyRecord extends ICompany {
  id: string;
}

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private readonly _firestore = inject(Firestore);

  public listCompanies(): Observable<ICompanyRecord[]> {
    const companiesRef = collection(this._firestore, 'companies');
    const companiesQuery = query(companiesRef, orderBy('name'));

    return collectionData(companiesQuery, { idField: 'id' }).pipe(
      map((docs) => docs as ICompanyRecord[])
    );
  }

  public async getCompany(id: string): Promise<ICompanyRecord> {
    const companyRef = doc(this._firestore, 'companies', id);
    const snap = await getDoc(companyRef);

    if (!snap.exists()) {
      throw new Error('Company not found');
    }

    return { id: snap.id, ...(snap.data() as ICompany) };
  }
}
