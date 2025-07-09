import { PeprModule } from "pepr";
import cfg from "./package.json";
import { NodeAffinity } from "./capabilities/node-affinity";
new PeprModule(cfg, [NodeAffinity]);
