export const MEMBER_LOGIN_URL: string = '/auth/login'
export const MEMBER_REGISTRATION_URL: string = '/auth/registration/member'
export const ADMIN_REGISTRATION_URL: string = '/auth/registration/admin'
export const VERIFICATION_URL: string = '/auth/email-verification-with-password-change'

export const PROPERTY_TYPE_GET_URL: string = '/group-owner/property-type/list'
export const PROPERTY_TYPE_UPDATE_URL: string = '/group-owner/property-type/edit'
export const PROPERTY_TYPE_ADD_URL: string = '/group-owner/property-type/add'
export const PROPERTY_TYPE_URL: string = '/group-owner/property-type'

export const SUBSCRIPTION_PLAN_GET_URL: string = 'group-owner/subscription/list/'
export const OWNER_SUBSCRIPTION_PLAN_GET_URL: string = 'subcription/list/'
export const SUBSCRIPTION_PLAN_ADD_URL: string = 'group-owner/subscription/add'
export const SUBSCRIPTION_PLAN_EDIT_URL: string = 'group-owner/subscription/edit'
export const SUBSCRIPTION_PLAN_URL: string = 'group-owner/subscription/'
export const VERIFY_SUBSCRIPTION_PLAN_URL: string = 'subcription/verify-subscribe'
export const SUBSCRIPTION_PLAN_STATUS_CHANGE_URL: string = "group-owner/subscription-status/"
export const ADD_ADMIN_URL: string = "group-owner/add-admin"

export const PROPERTY_GET_URL: string = 'property/list'
export const PROPERTY_DETAILS_URL: string = 'property/details'
export const PROPERTY_URL: string = 'property'
export const PROPERTY_ADD_URL: string = 'property/add'
export const PROPERTY_SAVE_DRAFT_URL: string = 'property/save-draft'
export const PROPERTY_SCAN_IMAGES_URL: string = 'property/scan-images'
export const ADMIN_PROPERTY_LIST_URL: string = 'property/admin/list'
export const ADMIN_PROPERTY_VERIFY_URL: string = 'property/admin/verify'
export const PROPERTY_DOCUMENTS_UPLOAD_URL = 'property/document-update'
export const ACCEPT_REJECT_PROPERTY_REQUEST_URL: string = 'property/accept-reject-send-request'
export const MASTER_PROPERTY_URL: string = 'property/master/'

export const TENANT_PROPERTY_GET_URL: string = '/tenant/property/list'
export const TENANT_SEND_PROPERTY_REQUEST_URL: string = '/tenant/property/send-request'
export const TENANT_PROPERTY_WISHLIST_ADD_URL: string = '/tenant/property/add-wishlist'
export const TENANT_PROPERTY_WISHLIST_REMOVE_URL: string = '/tenant/property/remove-wishlist'

export const PM_LL_SAVE_POST_URL: string = '/post/wishlist'

export const TENANT_POST_ADD_URL: string = '/tenant/post/add'
export const TENANT_POST_UPDATE_URL: string = '/tenant/post/update'
export const TENANT_POST_IS_ACTIVE_URL: string = '/tenant/post/is_active'
export const TENANT_POST_LIST_URL: string = '/tenant/post/list'
export const TENANT_POST_DETAILS_URL: string = '/tenant/post/details'
export const TENANT_POST_DELETE_URL: string = '/tenant/post/delete'
export const POST_LIST_URL: string = '/post/list/'

export const POST_DETAILS_URL: string = '/post/details'
export const POST_REQUEST_SEND_URL: string = '/post/send-request'
export const POST_RECEIVE_REQUEST_URL: string = '/post/recived-request'
export const POST_ACCEPT_REJECT_REQUEST_URL: string = '/post/accept-reject-send-request'
export const POST_TENANT_INVITATIONS_URL: string = '/post/tenant-invitations'

export const EXPLOER_PROPERTY: string = '/property/exploer'

export const SAVED_PROPERTY: string = '/tenant/property/show-wishlist'
export const SAVED_PROPERTY_TYPES: string = 'tenant/property/show-category-wishlist'

export const REQUEST_LIST_URL: string = 'tenant/property/request-list'

export const GET_USER_LIST = `user-managment/list/`
export const GET_MEMBER_DETAIL_URL = `user-managment/member-details/`
export const MEMBER_SCHEDULES_URL : string = "user-managment/member-schedule-list/"
export const MEMBER_CHAT_LIST_URL : string = "user-managment/member-chat-list/"
export const MEMBER_CHAT_DETAILS_URL : string = "user-managment/member-chat-details/"
export const MEMBER_POSTS_URL : string = "user-managment/member-post-list/"
export const MEMBER_PROPERTIES_URL : string = "user-managment/member-property-list-details/"

export const TENANT_REQUEST_PROPERTY_WISE_URL: string = 'property/property-wise-request'

export const PAYMENT_URL: string = 'subcription/member-subscribe'
export const CANCEL_SUBSCRIPTION_URL: string = 'subcription/cancel-subscribe'
export const SUBSCRIPTION_HISTORY_URL: string = 'subcription/history'



//CMS
//faq
export const FAQ_GET_URL: string = '/cms/faq'
export const GET_WHAT_WE_DO__URL: string = 'cms/what_we_do'
// export const GET_FAQ_ADD_URL: string = '/cms/faq'
// export const GET_FAQ_URL: string = '/cms/faq'

export const GET_TERMS_AND_CONDITIONS_URL: string = "cms/policy-terms-conditions"
export const GET_PROPERTY_TYPE: string = "cms/property/type"
export const GET_PROPERTY_FEATURED: string = "cms/property/featured"
export const GET_WHAT_WE_DO: string = "cms/what_we_do"
export const GET_FEEDBACK_CMS: string = "cms/feedback-list"
export const DROP_US_A_LINE_URL: string = "cms/drop_us_a_line"

// GET_FAQ_GET_URL,GET_FAQ_UPDATE_URL,GET_FAQ_ADD_URL,GET_FAQ_URL
// export const PAYMENT_URL : string = 'subcription/member-subscribe'

export const CREATE_SCHEDULE_VISIT_URL: string = 'schedule/create'
export const GET_SCHEDULE_VISIT_URL: string = 'schedule/list/'
export const STATUS_SCHEDULE_VISIT_URL: string = 'schedule/accept-reject/'

export const CHAT_LIST_URL: string = 'message/chat-users-list'
export const CHAT_CONTENT_URL: string = 'message/list'

export const USER_REPORT_SUBMIT_URL: string = 'user-report/submit'
export const USER_REPORT_LIST_URL: string = 'user-report/list'
export const USER_REPORT_REVIEW_URL: string = 'user-report/review/'

export const MY_PROFILE_UPDATE : string = 'user-managment/update-profile'
export const PM_ONBOARDING_STATUS_URL: string = 'user-managment/pm-onboarding/status'
export const PM_ONBOARDING_SUBMIT_URL: string = 'user-managment/pm-onboarding/submit'
export const PM_ONBOARDING_COMPLETE_URL: string = 'user-managment/pm-onboarding/complete-setup'
export const PM_ONBOARDING_REVIEW_URL: string = 'user-managment/pm-onboarding/review/'
export const PM_AGENTBOX_INTEGRATIONS_URL: string = 'user-managment/pm-integrations/agentbox'