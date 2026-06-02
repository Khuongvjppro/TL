export const ROLE_LABEL = {
  ADMIN: "Quản trị viên",
  MANAGER: "Quản lý",
  STAFF: "Nhân viên",
  CASHIER: "Thu ngân",
  BARISTA: "Pha chế",
  CUSTOMER: "Khách hàng",
};

const ROLE_KEY_MATCHERS = {
  ADMIN: ["admin", "quantrivien", "quntrvin", "quntrvin", "quntrv"],
  MANAGER: ["manager", "quanly", "qunly"],
  STAFF: ["staff", "nhanvien", "nhnvin"],
  CASHIER: ["cashier", "thungan"],
  BARISTA: ["barista", "phache"],
  CUSTOMER: ["customer", "khachhang", "khchhng", "khhng"],
};

const hasEncodingIssue = (value = "") => {
  return (
    value.includes("?") ||
    value.includes("�") ||
    value.includes("•") ||
    /[ÃÂÐð]/.test(value)
  );
};

const normalizeTextKey = (value = "") =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");

const includesAll = (text, parts) => parts.every((part) => text.includes(part));

export const getRoleKey = (roleLike) => {
  if (!roleLike) return null;

  const upper = String(roleLike).trim().toUpperCase();
  if (ROLE_LABEL[upper]) return upper;

  const key = normalizeTextKey(String(roleLike));

  if (includesAll(key, ["khach", "hang"]) || includesAll(key, ["kh", "hng"])) {
    return "CUSTOMER";
  }
  if (includesAll(key, ["quan", "tri"]) || key.includes("quantr")) {
    return "ADMIN";
  }
  if (includesAll(key, ["quan", "ly"]) || key.includes("quanl")) {
    return "MANAGER";
  }
  if (
    includesAll(key, ["nhan", "vien"]) ||
    (key.includes("nhan") && key.includes("vi")) ||
    key.includes("nhnvin")
  ) {
    return "STAFF";
  }

  if (key.includes("kh") && (key.includes("hang") || key.includes("hng"))) {
    return "CUSTOMER";
  }
  if (
    key.includes("quan") &&
    (key.includes("tri") || key.includes("trv") || key.includes("trvin"))
  ) {
    return "ADMIN";
  }
  if (key.includes("quan") && key.includes("ly")) {
    return "MANAGER";
  }

  for (const [roleKey, patterns] of Object.entries(ROLE_KEY_MATCHERS)) {
    if (patterns.some((pattern) => key.includes(pattern))) {
      return roleKey;
    }
  }

  return null;
};

export const getSafeText = (value, fallback = "") => {
  const text = String(value || "").trim();
  const roleKey = getRoleKey(text);
  if (roleKey) {
    return ROLE_LABEL[roleKey];
  }

  if (!text || hasEncodingIssue(text)) {
    return fallback;
  }
  return text;
};

export const getDisplayName = (user) => {
  const rawFullName = String(user?.fullName || "").trim();
  const roleFromName = getRoleKey(rawFullName);
  if (rawFullName && !hasEncodingIssue(rawFullName) && !roleFromName) {
    return rawFullName;
  }

  const roleKey = getRoleKey(user?.role) || roleFromName;
  return ROLE_LABEL[roleKey] || "Bạn";
};

export const getRoleLabel = (role) => {
  const roleKey = getRoleKey(role);
  if (roleKey) return ROLE_LABEL[roleKey];

  if (!role || hasEncodingIssue(String(role))) {
    return "Người dùng";
  }

  return role;
};

export const sanitizeUser = (user) => {
  if (!user) return user;

  const roleKey = getRoleKey(user.role) || getRoleKey(user.fullName);
  const fullName = getSafeText(user.fullName);

  return {
    ...user,
    role: roleKey || user.role,
    fullName: fullName || (roleKey ? ROLE_LABEL[roleKey] : user.fullName),
  };
};
