import api from ".";
import {
  GET_MEMBER_DETAIL_URL,
  GET_USER_LIST,
  MEMBER_CHAT_DETAILS_URL,
  MEMBER_CHAT_LIST_URL,
  MEMBER_POSTS_URL,
  MEMBER_PROPERTIES_URL,
  MEMBER_SCHEDULES_URL,
  USER_REPORT_LIST_URL,
  USER_REPORT_REVIEW_URL,
  USER_REPORT_SUBMIT_URL,
  PM_ONBOARDING_STATUS_URL,
  PM_ONBOARDING_SUBMIT_URL,
  PM_ONBOARDING_COMPLETE_URL,
  PM_ONBOARDING_REVIEW_URL,
  PM_AGENTBOX_INTEGRATIONS_URL,
} from "./constant";

export const getUserManagementList = async (role: string, page: number, count: number, params: {search?: string} = {} ) => {    
  const res = await api.get(GET_USER_LIST + `${role}/${page}/${count}`, {params : params}); 
  return res.data;
};


export const getMemberDetailApi = async (id: string) => {    
  const res = await api.get(GET_MEMBER_DETAIL_URL + id); 
  return res.data;
};

export const getMemberPostDetail = async (id: string) => {    
  const res = await api.get(`user-managment/member-post-list/` + id); 
  return res.data;
};

export const getMemberChatDetail = async (id: string) => {    
  try {
    const res = await api.get(MEMBER_CHAT_LIST_URL + id); 
    console.log(res, "chat list res ")
    return res.data;
  } catch (error) {
    console.error(error, "<--error ")
  }
};

export const getMemberChatConversation = async (sender: string, receiver:string) => {    
  const res = await api.get(`user-managment/member-chat-details/${sender}/${receiver}`); 
  return res.data;
};

export const getMemberScheduleVisitDetail = async (id: string) => {    
  try {
    const res = await api.get(`user-managment/member-schedule-list/` + id); 
    return res.data;
  } catch (error) {
    console.error(error, "<--Error")
  }
};

export const getPropertyListDetail = async (id: string, page:number, limit:number) => {    
  try {
    const res = await api.get(`user-managment/member-property-list/${id}/${page}/${limit}`); 
    return res.data;
  } catch (error) {
    console.error(error, "<--Error")
  }
};

export const getMemberSchedulesApi = async (id: string, page:number, limit: number) => {    
  const res = await api.get(MEMBER_SCHEDULES_URL + page + '/' + limit + '/' + id); 
  return res.data;
};

export const getMemberChatListsApi = async (id: string, page:number, limit: number) => {    
  const res = await api.get(MEMBER_CHAT_LIST_URL + page + '/' + limit + '/' + id); 
  return res.data;
};

export const getMemberChatDetailsApi = async (sid: string, rid: string) => {    
  const res = await api.get(MEMBER_CHAT_DETAILS_URL + sid + "/" + rid); 
  return res.data;
};

export const getMemberPropertiesApi = async (id: string, page:number, limit: number) => {    
  const res = await api.get(MEMBER_PROPERTIES_URL + page + '/' + limit + '/' + id); 
  return res.data;
};

export const getMemberPostsAPI = async (id: string, page:number, limit: number) => {    
  const res = await api.get(MEMBER_POSTS_URL + page + '/' + limit + '/' + id); 
  return res.data;
};

export const submitUserReportApi = async (payload: {
  reported_user_id: string;
  reason: string;
  details?: string;
}) => {
  const res = await api.post(USER_REPORT_SUBMIT_URL, payload);
  return res.data;
};

export const listUserReportsApi = async (params: {
  page?: number;
  limit?: number;
  status?: string;
} = {}) => {
  const res = await api.get(USER_REPORT_LIST_URL, { params });
  return res.data;
};

export const reviewUserReportApi = async (
  reportId: string,
  payload: {
    action: "WARN" | "DISMISS";
    warning_message?: string;
    admin_note?: string;
  }
) => {
  const res = await api.patch(USER_REPORT_REVIEW_URL + reportId, payload);
  return res.data;
};

export const getPmOnboardingStatusApi = async () => {
  const res = await api.get(PM_ONBOARDING_STATUS_URL);
  return res.data;
};

export const submitPmVerificationApi = async (payload: {
  state_or_territory: string;
  professional_category: string;
  licence_number: string;
  legal_name_on_register: string;
  agency_trading_name_and_abn: string;
  consent_to_register_check: boolean;
}) => {
  const res = await api.post(PM_ONBOARDING_SUBMIT_URL, payload);
  return res.data;
};

export const completePmOnboardingSetupApi = async (payload: {
  team_invites?: string[];
  listing_feed_url?: string;
}) => {
  const res = await api.post(PM_ONBOARDING_COMPLETE_URL, payload);
  return res.data;
};

export const reviewPmVerificationApi = async (
  uid: string,
  payload: {
    status: "APPROVED" | "REJECTED";
    rejection_reason?: string;
  }
) => {
  const res = await api.patch(PM_ONBOARDING_REVIEW_URL + uid, payload);
  return res.data;
};

export const getPmAgentboxFeedsApi = async () => {
  const res = await api.get(PM_AGENTBOX_INTEGRATIONS_URL);
  return res.data;
};

export const linkPmAgentboxFeedApi = async (payload: {
  office_name: string;
  agent_id: string;
}) => {
  const res = await api.post(PM_AGENTBOX_INTEGRATIONS_URL, payload);
  return res.data;
};