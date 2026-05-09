declare namespace StartupState.API {

  namespace Recommend {
    export interface IRequest {
      profileId: string;
    }
    export interface IResponse {
      sessionId: string;
      summary: string;
      recommendations: Array<{
        resourceId: string;
        tier: 'most-relevant' | 'worth-knowing' | 'save-for-later';
        rationale: string;
      }>;
    }
  }

  namespace RecommendCompanies {
    export interface IRequest {
      profileId: string;
    }
    export interface IResponse {
      sessionId: string;
      summary: string;
      recommendations: Array<{
        companyId: string;
        tier: 'most-aligned' | 'worth-watching' | 'adjacent';
        rationale: string;
      }>;
    }
  }

  namespace SendBriefingEmail {
    export interface IRequest {
      sessionId: string;
      toEmail: string;
    }
    export interface IResponse {
      success: boolean;
    }
  }

  namespace RequestCompanyClaim {
    export interface IRequest {
      companyId: string;
      claimerName: string;
      claimerRole: string;
      claimerEmail: string;
    }
    export interface IResponse {
      claimId: string;
      autoApproved?: boolean;
      companyId?: string;
    }
  }

  namespace VerifyCompanyClaim {
    export interface IRequest {
      token: string;
    }
    export interface IResponse {
      status: 'approved' | 'pending_review';
      companyId: string;
    }
  }

  namespace SetAdminRole {
    export interface IRequest {
      uid: string;
    }
    export interface IResponse {
      success: boolean;
    }
  }

  namespace ApproveClaim {
    export interface IRequest {
      claimId: string;
    }
    export interface IResponse {
      success: boolean;
    }
  }

  namespace RejectClaim {
    export interface IRequest {
      claimId: string;
    }
    export interface IResponse {
      success: boolean;
    }
  }

  namespace UpdateCompanyProfile {
    export interface IJobPosting {
      title: string;
      link?: string;
    }
    export interface IRequest {
      companyId: string;
      description?: string;
      isHiring?: boolean;
      jobPostings?: IJobPosting[];
      employeeCount?: string;
      sector?: string;
    }
    export interface IResponse {
      success: boolean;
    }
  }

}
