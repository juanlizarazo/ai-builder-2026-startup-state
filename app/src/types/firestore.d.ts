declare namespace StartupState {
  namespace Firestore {

    interface Timestamp {
      seconds: number;
      nanoseconds: number;
      toDate(): Date;
    }

    namespace Resource {
      type ResourceStatus = 'draft' | 'published';
      type ResourceStage = 'Pre-Revenue' | 'Early Stage Growth' | 'Late Stage Growth' | 'All Stages';
      type ResourceNeed = 'capital' | 'mentorship' | 'customers' | 'hiring' | 'legal' | 'space' | 'technical' | 'marketing';

      interface IResource {
        id?: string;
        title: string;
        description: string;
        link?: string;
        email?: string;
        industries: string[];
        locations: string[];
        communities: string[];
        topics: string[];
        stage: ResourceStage;
        needs: ResourceNeed[];
        status: ResourceStatus;
        embedding?: number[];
        createdAt: Timestamp;
        updatedAt: Timestamp;
      }
    }

    namespace Profile {
      type FounderStage = 'Pre-Revenue' | 'Early Stage Growth' | 'Late Stage Growth';
      type FounderUrgency = 'fast' | 'steady' | 'exploring';
      type InvestorStage = 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B+' | 'Growth';
      type InvestorCheckSize = 'lt50k' | '50k-250k' | '250k-1m' | '1m-plus';

      interface IFounderProfile {
        id?: string;
        uid: string;
        kind: 'founder';
        stage: FounderStage;
        industries: string[];
        county: string;
        needs: string[];
        urgency: FounderUrgency;
        updatedAt: Timestamp;
      }

      interface IInvestorProfile {
        id?: string;
        uid: string;
        kind: 'investor';
        sectors: string[];
        stages: InvestorStage[];
        geoCounties: string[];
        checkSize: InvestorCheckSize;
        lookingFor: string[];
        updatedAt: Timestamp;
      }

      type IProfile = IFounderProfile | IInvestorProfile;
    }

    namespace Session {
      interface IRecommendedResource {
        resourceId: string;
        tier: 'most-relevant' | 'worth-knowing' | 'save-for-later';
        rationale: string;
      }

      interface IRecommendedCompany {
        companyId: string;
        tier: 'most-aligned' | 'worth-watching' | 'adjacent';
        rationale: string;
      }

      interface IFounderSession {
        id?: string;
        uid: string;
        kind: 'founder';
        profileSnapshot: Profile.IFounderProfile;
        recommendations: IRecommendedResource[];
        summary?: string;
        createdAt: Timestamp;
      }

      interface IInvestorSession {
        id?: string;
        uid: string;
        kind: 'investor';
        profileSnapshot: Profile.IInvestorProfile;
        recommendations: IRecommendedCompany[];
        summary?: string;
        createdAt: Timestamp;
      }

      type ISession = IFounderSession | IInvestorSession;
    }

    namespace User {
      interface IUserProfile {
        id?: string;
        uid: string;
        email?: string;
        displayName?: string;
        photoURL?: string;
        kind: 'founder' | 'investor' | 'both';
        createdAt: Timestamp;
      }
    }

    namespace Company {
      type CompanyStage = 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B' | 'Series C' | 'Series D+' | 'Bootstrapped';

      interface IJobPosting {
        title: string;
        link?: string;
      }

      interface ICompany {
        id?: string;
        name: string;
        website?: string;
        linkedin?: string;
        description?: string;
        address?: string;
        city?: string;
        county?: string;
        state?: string;
        lat?: number;
        lng?: number;
        stage?: CompanyStage;
        sector?: string;
        employeeCount?: string;
        yearFounded?: number;
        isHiring: boolean;
        jobPostings: IJobPosting[];
        photoUrls: string[];
        claimedBy?: string;
        updatedAt: Timestamp;
        createdAt: Timestamp;
      }
    }

    namespace Claim {
      type ClaimStatus = 'pending' | 'pending_review' | 'approved' | 'rejected';

      interface IClaim {
        id?: string;
        uid: string;
        companyId: string;
        claimerName: string;
        claimerRole: string;
        claimerEmail: string;
        verificationToken: string;
        tokenExpiresAt: Timestamp;
        status: ClaimStatus;
        createdAt: Timestamp;
        reviewedAt?: Timestamp;
      }
    }

    namespace Metric {
      interface IMetric {
        id?: string;
        briefingsCount: number;
        updatedAt: Timestamp;
      }
    }

    namespace Mail {
      interface IMailMessage {
        to: string | string[];
        message: {
          subject: string;
          html: string;
          text?: string;
        };
      }

      interface IMail {
        id?: string;
        to: string;
        message: IMailMessage['message'];
        createdAt: Timestamp;
      }
    }

  }
}
