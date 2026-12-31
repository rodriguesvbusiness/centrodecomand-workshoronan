import { seedEvent } from "./seed/event";
import { seedSponsors } from "./seed/sponsors";
import { seedMarketing } from "./seed/marketing";
import { seedResearch } from "./seed/research";
import { seedTasks } from "./seed/tasks";
import { seedRisks } from "./seed/risks";
import { seedOperations } from "./seed/operations";
import { seedStrategy } from "./seed/strategy";
import { seedBarberScore } from "./seed/barberScore";

export function seed() {
  return {
    ...seedEvent(),
    ...seedSponsors(),
    ...seedMarketing(),
    ...seedResearch(),
    ...seedTasks(),
    ...seedRisks(),
    ...seedOperations(),
    ...seedStrategy(),
    ...seedBarberScore(),
  };
}
