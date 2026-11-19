/** Assert role → home route mapping used by mobile auth redirects. */
const cases = {
  public: "/(citizen)/(tabs)",
  patrol: "/(patrol)",
  municipal: "/(municipal)",
  admin: "/(authority)/(tabs)",
  supervisor: "/(authority)/(tabs)",
  reviewer: "/(authority)/(tabs)",
};

function homeFor(role) {
  if (role === "public") return "/(citizen)/(tabs)";
  if (role === "patrol") return "/(patrol)";
  if (role === "municipal") return "/(municipal)";
  return "/(authority)/(tabs)";
}

for (const [role, expected] of Object.entries(cases)) {
  const got = homeFor(role);
  if (got !== expected) {
    console.error(`FAIL homeFor(${role}) => ${got}, expected ${expected}`);
    process.exit(1);
  }
}
console.log("OK homeFor check");
