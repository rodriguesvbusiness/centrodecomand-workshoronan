import { uid } from "../../shared/format";
export const withIds = <Row extends object>(rows: Row[]) =>
  rows.map((row) => ({ id: uid(), ...row }));
