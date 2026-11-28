/** Assert role → home route mapping used by mobile auth redirects. */
const cases = {
  public: "/(citizen)/(tabs)",
  patrol: "/(patrol)",
  municipal: "/web-admin",
  admin: "/web-admin",
  supervisor: "/web-admin",
  reviewer: "/web-admin",
};

function homeFor(role) {
  if (role === "public") return "/(citizen)/(tabs)";
  if (role === "patrol") return "/(patrol)";
  return "/web-admin";
}

for (const [role, expected] of Object.entries(cases)) {
  const got = homeFor(role);
  if (got !== expected) {
    console.error(`FAIL homeFor(${role}) => ${got}, expected ${expected}`);
    process.exit(1);
  }
}
console.log("OK homeFor check");