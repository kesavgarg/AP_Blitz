/** Where an account lands when it opens the site already signed in. */
export function homeFor(role: string) {
  if (role === "BLITZER") return "/student/dashboard";
  if (role === "FOUNDER") return "/admin";
  return "/workspace";
}
