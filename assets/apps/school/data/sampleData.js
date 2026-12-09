/* 脱敏通用示例数据：3 片区 + 3 幼儿园 + 2 小学 + 1 初中 + 2 安家组合（可一键清空） */

export const SAMPLE_STATE = {
  schemaVersion: 1,
  isDemo: true,
  profile: {
    childName: "宝宝",
    birthYm: "2024-06",
    city: "",
    dadWorkplace: "",
    momWorkplace: "",
    budget: { enabled: false, maxMonthlyTotal: null, maxRentMonthly: null, maxTuitionMonthly: null },
    redlines: {
      maxCommuteEnabled: false,
      maxSingleCommuteMin: 45,
      requireNursery2yo: false,
      requireRentEligible: false,
      requireOutdoorYard: false,
      rejectNewRenovation: false
    }
  },
  perspectives: {
    activeId: "balanced",
    customWeights: { education: 5, commute: 4, rent: 4, living: 4, cost: 3 }
  },
  zones: [
    {
      id: "z_demo_1",
      name: "示例·梧桐里片区",
      note: "老小区为主，生活配套成熟，租金中等",
      commute: { dadMin: 28, momMin: 35, dropoffMin: 10, peakStability: 4 },
      rent: { minMonthly: 4500, maxMonthly: 6000, canRentEnroll: true, supplyScore: 4, communityQuality: 3, rentEnrollFriendly: 4 },
      living: { marketScore: 5, medicalScore: 4, parkScore: 3, transitScore: 4 },
      poi: { lat: null, lng: null },
      checklist: { z_rent: true, z_price: true, z_market: true, z_noise: false, z_medical: false, z_park: false, z_commute: true },
      updatedAt: 1700000001000
    },
    {
      id: "z_demo_2",
      name: "示例·青禾新城片区",
      note: "次新房集中，社区品质好，租金偏高",
      commute: { dadMin: 42, momMin: 48, dropoffMin: 14, peakStability: 3 },
      rent: { minMonthly: 7000, maxMonthly: 9500, canRentEnroll: null, supplyScore: 3, communityQuality: 5, rentEnrollFriendly: 2 },
      living: { marketScore: 4, medicalScore: 3, parkScore: 5, transitScore: 3 },
      poi: { lat: null, lng: null },
      checklist: { z_rent: true, z_price: false, z_market: true, z_noise: true, z_medical: false, z_park: true, z_commute: false },
      updatedAt: 1700000002000
    },
    {
      id: "z_demo_3",
      name: "示例·南塘老街片区",
      note: "通勤最短，房龄偏老，医疗资源一般",
      commute: { dadMin: 18, momMin: 22, dropoffMin: 6, peakStability: 5 },
      rent: { minMonthly: 3800, maxMonthly: 5200, canRentEnroll: true, supplyScore: 5, communityQuality: 2, rentEnrollFriendly: 3 },
      living: { marketScore: 5, medicalScore: 2, parkScore: 3, transitScore: 5 },
      poi: { lat: null, lng: null },
      checklist: { z_rent: true, z_price: true, z_market: true, z_noise: true, z_medical: true, z_park: false, z_commute: true },
      updatedAt: 1700000003000
    }
  ],
  schools: [
    {
      id: "s_demo_k1",
      stage: "kindergarten",
      name: "示例·梧桐里幼儿园",
      zoneId: "z_demo_1",
      note: "公办一级园，需摇号",
      fees: { tuitionMonthly: 1800, mealMonthly: 600, otherMonthly: 200 },
      scores: { overallScore: 4, teacherScore: 4, facilityScore: 3, safetyScore: 4 },
      stageMeta: {
        hasNursery2yo: true, enrollMonth: "9月", ratioText: "1:7（两教一保）",
        hasOutdoorYard: true, isNewRenovation: false, hasCctv: true,
        separationPolicy: "允许家长陪园 3 天"
      },
      poi: { lat: null, lng: null },
      checklist: { k_tour: true, k_yard: true, k_ratio: true, k_meal: true, k_sleep: false, k_toilet: false, k_teacher: true, k_commute: true },
      updatedAt: 1700000011000
    },
    {
      id: "s_demo_k2",
      stage: "kindergarten",
      name: "示例·青禾实验幼儿园",
      zoneId: "z_demo_2",
      note: "民办双语，硬件新，费用高",
      fees: { tuitionMonthly: 6800, mealMonthly: 900, otherMonthly: 1200 },
      scores: { overallScore: 5, teacherScore: 4, facilityScore: 5, safetyScore: 4 },
      stageMeta: {
        hasNursery2yo: true, enrollMonth: "春季插班", ratioText: "1:5（三教一保）",
        hasOutdoorYard: true, isNewRenovation: true, hasCctv: true,
        separationPolicy: "分三周渐进适应"
      },
      poi: { lat: null, lng: null },
      checklist: { k_tour: true, k_yard: true, k_ratio: false, k_meal: true, k_sleep: true, k_toilet: true, k_teacher: false, k_commute: false },
      updatedAt: 1700000012000
    },
    {
      id: "s_demo_k3",
      stage: "kindergarten",
      name: "示例·南塘街道幼儿园",
      zoneId: "z_demo_3",
      note: "街道办园，无托班",
      fees: { tuitionMonthly: 1200, mealMonthly: 500, otherMonthly: 100 },
      scores: { overallScore: 3, teacherScore: 3, facilityScore: 2, safetyScore: 4 },
      stageMeta: {
        hasNursery2yo: false, enrollMonth: "9月", ratioText: "1:10（两教无保）",
        hasOutdoorYard: false, isNewRenovation: null, hasCctv: null,
        separationPolicy: ""
      },
      poi: { lat: null, lng: null },
      checklist: { k_tour: true, k_yard: false, k_ratio: true, k_meal: false, k_sleep: false, k_toilet: true, k_teacher: false, k_commute: true },
      updatedAt: 1700000013000
    },
    {
      id: "s_demo_p1",
      stage: "primary",
      name: "示例·梧桐里小学",
      zoneId: "z_demo_1",
      note: "片区对口，单校划片",
      fees: { tuitionMonthly: 0, mealMonthly: 500, otherMonthly: 300 },
      scores: { overallScore: 4, teacherScore: 4, facilityScore: 3, safetyScore: 5 },
      stageMeta: {
        enrollRule: "单校划片", hukouYears: "落户满3年", rentPolicy: "租房统筹（需居住证满1年）",
        aftercareText: "晚托至18:00", feedMiddleName: "示例·梧桐里中学"
      },
      poi: { lat: null, lng: null },
      checklist: { p_tour: true, p_policy: true, p_rent: true, p_after: true, p_feed: true, p_commute: false },
      updatedAt: 1700000021000
    },
    {
      id: "s_demo_p2",
      stage: "primary",
      name: "示例·青禾外国语小学",
      zoneId: "z_demo_2",
      note: "民办摇号，英语强",
      fees: { tuitionMonthly: 5800, mealMonthly: 800, otherMonthly: 900 },
      scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 4 },
      stageMeta: {
        enrollRule: "民办摇号", hukouYears: "无年限", rentPolicy: "不限户籍，摇号录取",
        aftercareText: "晚托至19:00", feedMiddleName: "本校初中部"
      },
      poi: { lat: null, lng: null },
      checklist: { p_tour: true, p_policy: false, p_rent: false, p_after: true, p_feed: true, p_commute: false },
      updatedAt: 1700000022000
    },
    {
      id: "s_demo_m1",
      stage: "middle",
      name: "示例·梧桐里中学",
      zoneId: "z_demo_1",
      note: "对口直升，指标生比例较高",
      fees: { tuitionMonthly: 0, mealMonthly: 600, otherMonthly: 400 },
      scores: { overallScore: 4, teacherScore: 4, facilityScore: 3, safetyScore: 4 },
      stageMeta: {
        enrollRule: "对口直升", highSchoolRate: "普高率约78% / 重高指标生",
        eveningStudy: "初三晚自习至20:30", boarding: "走读"
      },
      poi: { lat: null, lng: null },
      checklist: { m_tour: true, m_rate: true, m_evening: true, m_commute: false, m_peer: false },
      updatedAt: 1700000031000
    }
  ],
  combos: [
    {
      id: "c_demo_1",
      name: "示例组合·梧桐里 12 年一条线",
      zoneId: "z_demo_1",
      kindergartenId: "s_demo_k1",
      primaryId: "s_demo_p1",
      middleId: "s_demo_m1",
      note: "幼小初同片区，通勤最短",
      updatedAt: 1700000041000
    },
    {
      id: "c_demo_2",
      name: "示例组合·青禾民办路线",
      zoneId: "z_demo_2",
      kindergartenId: "s_demo_k2",
      primaryId: "s_demo_p2",
      middleId: null,
      note: "硬件最好，但预算压力大",
      updatedAt: 1700000042000
    }
  ],
  timeline: {
    completedIds: ["t_tuoban"],
    customNotes: {}
  }
};
