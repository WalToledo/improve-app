// Regla de registro cerrado (spec 002): solo con el flag encendido y sin usuarios existentes.
export function registroPermitido(signupEnabled: boolean, hayUsuarios: boolean): boolean {
  return signupEnabled && !hayUsuarios;
}

export const signupEnabled = () => process.env.SIGNUP_ENABLED === "true";
