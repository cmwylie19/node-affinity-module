# Spike NodeAffinity Capability

create a 3 node k3d cluster

```bash
npm run k3d-setup 
```

label 2 out of the 4 nodes as `kubernetes.io/role=target-pool`

```bash
kubectl label no k3d-node-affinity-agent-0 kubernetes.io/role=target-pool
kubectl label no k3d-node-affinity-agent-1 kubernetes.io/role=target-pool
```

Create the namespaces

```bash
kubectl create ns red
kubectl create ns blue
kubectl create ns green
```

Create some pods 

```bash
k run aaa --image=nginx -n red
k run aaa --image=nginx -n blue
k run aaa --image=nginx -n green
```

Make sure they are landed on the target pool nodes

```bash
> kubectl get pods -o wide -A | egrep aaa
blue          aaa                                       1/1     Running     0          38s   10.42.1.7    k3d-node-affinity-agent-1    <none>           <none>
green         aaa                                       1/1     Running     0          38s   10.42.1.8    k3d-node-affinity-agent-1    <none>           <none>
red           aaa                                       1/1     Running     0          38s   10.42.0.10   k3d-node-affinity-agent-0    <none>           <none>
```

Finally ensure they have the affinity

```bash
> k get po aaa -n green -ojsonpath="{.spec.affinity}" | jq
{
  "nodeAffinity": {
    "requiredDuringSchedulingIgnoredDuringExecution": {
      "nodeSelectorTerms": [
        {
          "matchExpressions": [
            {
              "key": "kubernetes.io/role",
              "operator": "In",
              "values": [
                "target-pool"
              ]
            }
          ]
        }
      ]
    }
  }
}
> k get po aaa -n blue -ojsonpath="{.spec.affinity}" | jq
{
  "nodeAffinity": {
    "requiredDuringSchedulingIgnoredDuringExecution": {
      "nodeSelectorTerms": [
        {
          "matchExpressions": [
            {
              "key": "kubernetes.io/role",
              "operator": "In",
              "values": [
                "target-pool"
              ]
            }
          ]
        }
      ]
    }
  }
}
> k get po aaa -n red -ojsonpath="{.spec.affinity}" | jq
{
  "nodeAffinity": {
    "requiredDuringSchedulingIgnoredDuringExecution": {
      "nodeSelectorTerms": [
        {
          "matchExpressions": [
            {
              "key": "kubernetes.io/role",
              "operator": "In",
              "values": [
                "target-pool"
              ]
            }
          ]
        }
      ]
    }
  }
}
```
