// Surveyor-info inputs a respondent fills in when whoFillOut = 'lyGroup'.
// `key` is a fixed internal identifier from the reference tool (stored as-is in
// Survey.surveyorInfoFields and SurveyResponse.surveyorInfo) — intentionally not
// translated. `labels` shows the field in all 5 app languages stacked.
export const SURVEYOR_INFO_FIELDS = [
  { key: 'Person_ID', labels: ['Số thẻ', 'User ID', '工號', 'ဝန်ထမ်းအမှတ်', 'ID pengguna'] },
  { key: 'Person_Name', labels: ['Họ tên', 'Full Name', '姓名', 'အမည်', 'Nama lengkap'] },
  { key: 'Department_Name', labels: ['Đơn vị', 'Department', '部門', 'ဌာန', 'Departemen'] },
  { key: 'Factory', labels: ['Nhà máy', 'Factory', '廠區', 'စက်ရုံ', 'Pabrik'] },
] as const;

export type SurveyorInfoKey = (typeof SURVEYOR_INFO_FIELDS)[number]['key'];
