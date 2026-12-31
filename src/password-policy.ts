export const passwordLimits = { minLength: 8, maxLength: 128 } as const;
export const passwordLengthText = `de ${passwordLimits.minLength} a ${passwordLimits.maxLength} caracteres`;
