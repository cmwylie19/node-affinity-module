import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { a, K8s } from "pepr";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

describe("node-affinity", () => {
  beforeAll(async () => {
    await execAsync("npm run k3d-setup");
    await execAsync("npx pepr build --custom-name node-affinity");
    await execAsync("kubectl label no k3d-node-affinity-agent-0 kubernetes.io/role=target-pool");
    await execAsync("kubectl label no k3d-node-affinity-agent-1 kubernetes.io/role=target-pool");
    await execAsync("kubectl create ns red");
    await execAsync("kubectl create ns blue");
    await execAsync("kubectl create ns green");
    await execAsync("helm install node-affinity ./dist/node-affinity-chart");
    await execAsync("kubectl wait --for=condition=ready -n pepr-system po -l app --timeout=180s");
    await execAsync("kubectl run aaa --image=nginx -n red");
    await execAsync("kubectl run aaa --image=nginx -n blue");
    await execAsync("kubectl run aaa --image=nginx -n green");
    await execAsync("kubectl run random-pod --image=nginx -n default");
  }, 240000);

  afterAll(async () => {
    await execAsync("k3d cluster delete node-affinity");
  });

  it("pods in capability namespace should have node affinity", async () => {
    const redPod = await K8s(a.Pod).InNamespace("red").Get("aaa");
    const bluePod = await K8s(a.Pod).InNamespace("blue").Get("aaa");
    const greenPod = await K8s(a.Pod).InNamespace("green").Get("aaa");
    const randomPod = await K8s(a.Pod).InNamespace("default").Get("random-pod");

    expect(
      redPod.spec.affinity?.nodeAffinity?.requiredDuringSchedulingIgnoredDuringExecution
        ?.nodeSelectorTerms[0].matchExpressions,
    ).toEqual(
      expect.arrayContaining([
        {
          key: "kubernetes.io/role",
          operator: "In",
          values: ["target-pool"],
        },
      ]),
    );

    expect(
      bluePod.spec.affinity?.nodeAffinity?.requiredDuringSchedulingIgnoredDuringExecution
        ?.nodeSelectorTerms[0].matchExpressions,
    ).toEqual(
      expect.arrayContaining([
        {
          key: "kubernetes.io/role",
          operator: "In",
          values: ["target-pool"],
        },
      ]),
    );

    expect(
      greenPod.spec.affinity?.nodeAffinity?.requiredDuringSchedulingIgnoredDuringExecution
        ?.nodeSelectorTerms[0].matchExpressions,
    ).toEqual(
      expect.arrayContaining([
        {
          key: "kubernetes.io/role",
          operator: "In",
          values: ["target-pool"],
        },
      ]),
    );

    expect(
      randomPod.spec.affinity?.nodeAffinity?.requiredDuringSchedulingIgnoredDuringExecution
        ?.nodeSelectorTerms[0].matchExpressions,
    ).toBeUndefined();
  });

  it("pods should land on the correct nodes based on affinity", async () => {
    const { stdout: nodeInfo } = await execAsync("kubectl get no -o wide");
    const nodeLines = nodeInfo.split("\n").slice(1).filter(Boolean);

    const targetPoolNodes = nodeLines
      .filter(line => line.includes("target-pool"))
      .map(line => line.split(/\s+/)[0]);

    const redPod = await K8s(a.Pod).InNamespace("red").Get("aaa");
    const bluePod = await K8s(a.Pod).InNamespace("blue").Get("aaa");
    const greenPod = await K8s(a.Pod).InNamespace("green").Get("aaa");

    expect(targetPoolNodes).not.toHaveLength(0);

    expect(targetPoolNodes).toContain(redPod.spec.nodeName);
    expect(targetPoolNodes).toContain(bluePod.spec.nodeName);
    expect(targetPoolNodes).toContain(greenPod.spec.nodeName);
  });
});
