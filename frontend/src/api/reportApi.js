import api from "./axiosConfig";

export const getDailyReport = (date) =>
  api.get("/reports/daily", { params: date ? { date } : {} });

export const getMonthlyReport = ({ year, month } = {}) =>
  api.get("/reports/monthly", {
    params: {
      ...(year ? { year } : {}),
      ...(month ? { month } : {}),
    },
  });

export const getRangeReport = ({ startDate, endDate } = {}) =>
  api.get("/reports/range", {
    params: {
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    },
  });

export const getYearlyReport = (year) =>
  api.get("/reports/yearly", { params: year ? { year } : {} });
