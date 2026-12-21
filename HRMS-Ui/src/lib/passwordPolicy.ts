export const PASSWORD_PATTERN =
  "(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{12,128}"

export const getPasswordRequirements = (password: string) => [
  { label: "At least 12 characters", met: password.length >= 12 },
  {
    label: "No more than 128 characters",
    met: password.length > 0 && password.length <= 128,
  },
  { label: "At least one lowercase letter", met: /[a-z]/.test(password) },
  { label: "At least one uppercase letter", met: /[A-Z]/.test(password) },
  { label: "At least one number", met: /[0-9]/.test(password) },
  { label: "At least one symbol", met: /[^A-Za-z0-9]/.test(password) },
]

export const passwordMeetsPolicy = (password: string): boolean =>
  getPasswordRequirements(password).every((requirement) => requirement.met)

export const PASSWORD_POLICY_LABEL =
  'Use 12-128 characters with uppercase, lowercase, a number, and a symbol.'
