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

}
