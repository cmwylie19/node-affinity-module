import { Capability, a } from "pepr";

export const NodeAffinity = new Capability({
  name: "node-affinity",
  description: "A simple example capability to show how things work.",
  namespaces: ["red", "blue", "green"],
});

const { When } = NodeAffinity;

When(a.Pod)
  .IsCreatedOrUpdated()
  .Mutate(po => {
    // only place pods in the above namespaces on nodes with the label 'kubernetes.io/role=target-pool'
    po.Raw.spec.affinity = po.Raw.spec.affinity || {
      nodeAffinity: {
        requiredDuringSchedulingIgnoredDuringExecution: {
          nodeSelectorTerms: [
            {
              matchExpressions: [],
            },
          ],
        },
      },
    };
    po.Raw.spec.affinity.nodeAffinity.requiredDuringSchedulingIgnoredDuringExecution.nodeSelectorTerms[0].matchExpressions.push(
      {
        key: "kubernetes.io/role",
        operator: "In",
        values: ["target-pool"],
      },
    );
  });
