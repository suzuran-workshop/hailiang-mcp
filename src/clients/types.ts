/** 全部接口共享的响应字段定义（按对接文档整理）。 */

export interface ClassCompareItem {
  dingdingClassId: string;
  classId: string;
  className: string;
  campusId: string;
  campusSectionId: string;
  campusSectionCode: string;
  schoolYear: string;
  initScore: number;
  dimScore: number;
  totalScore: number;
  redFlagCount: number;
}

export interface ClassCompareData {
  startTime: string;
  endTime: string;
  classList: ClassCompareItem[];
}

export interface ClassScoreDetailItem {
  dingdingClassId: string;
  classId: string;
  className: string;
  checkDate: string;
  dimName: string;
  itemName: string;
  optionName: string;
  score: number;
  scoreType: number;
}

export interface ClassScoreDetailData {
  total: number;
  pageNum: number;
  pageSize: number;
  list: ClassScoreDetailItem[];
}

export interface BehaviourInnerRecord {
  optionName: string;
  targetName: string;
  score: number;
  submitTime: string;
  moduleName: string;
}

export interface BehaviourRecord {
  dingdingStudentIds: string;
  studentName: string;
  behaviourRecords: {
    sumScore: number;
    addScore: number;
    minusScore: number;
    sumCoin: number;
    changeCoin: number;
    behaviourInnerResponses: BehaviourInnerRecord[];
  };
}

export interface Medal {
  medalName: string;
  activityName?: string;
  medalType: number;
  medalModel: number;
  medalRank: number;
  medalRankName: string;
  awardTime: string | null;
  logoUrl: string;
}

export interface HonorRecord {
  dingdingStudentIds: string;
  studentName: string;
  awardMedaCount: number;
  awardMedalList: Medal[];
  notAwardMedalList: Medal[];
}

export interface RankItem {
  rank: number;
  studentName: string;
  className: string;
  praiseCount: number;
}

export interface NameValue {
  name: string;
  value: string;
}

export interface FiveEducationDistribution {
  proportion: number;
  extraScore: number;
  subtractScore: number;
  commentCount: number;
  moduleCode: number;
  moduleName: string;
}

export interface TeacherEvaluateStatisticsItem {
  dingdingClassId: string;
  className: string;
  evaluateNum: {
    totalNum: number;
    averageNum: number;
    averageDayNum: number;
    percent: string;
    lastSameTime: string;
    childrenTotalNum: NameValue[];
    title: string;
    childrenTitle: string;
  };
  teacherParticipationRate: {
    teacherNum: number;
    participationTeacherNum: number;
    rate: string;
    percent: string;
    lastSameTime: string;
    childrenRate: NameValue[];
    title: string;
    childrenTitle: string;
  };
  fiveEducation: {
    totalScore: number;
    distributions: FiveEducationDistribution[];
    title: string;
  };
}

export interface StudentConver {
  totalRate: string;
  totalStudentNum: number;
  noEvaluateStudentNum: number;
  averageEvaluateNum: number;
  percent: string;
  lastSameTime: string;
  childrenRate: NameValue[];
  title: string;
  childrenTitle: string;
}

export interface StudentEvaluateStatisticsItem {
  dingdingClassId: string;
  className: string;
  studentConver: StudentConver;
}
