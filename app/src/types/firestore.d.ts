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

      interface IProfile {
        id?: string;
        uid: string;
        stage: FounderStage;
        industries: string[];
        county: string;
        needs: string[];
        urgency: FounderUrgency;
        updatedAt: Timestamp;
      }
    }

    namespace Session {
      interface IRecommendedResource {
        resourceId: string;
        tier: 'most-relevant' | 'worth-knowing' | 'save-for-later';
        rationale: string;
      }

      interface ISession {
        id?: string;
        uid: string;
        profileSnapshot: Profile.IProfile;
        recommendations: IRecommendedResource[];
        summary?: string;
        createdAt: Timestamp;
      }
    }

    namespace User {
      interface IUserProfile {
        id?: string;
        uid: string;
        email?: string;
        displayName?: string;
        isAnonymous: boolean;
        claimedCompanyIds: string[];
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
