/* ===========================================================================
 * DATA :: LABS
 * ========================================================================= */
export const LABS = [
  /* ---------------- DOMAIN 1 ---------------- */
  {
    id: "L1.1",
    domain: 1,
    title: "Subnet a /24 into 6 usable subnets",
    scenario:
      "You are given 192.168.50.0/24 and must carve it into at least 6 equal subnets, each supporting up to 25 hosts, then assign the first three to LAN segments.",
    diagram:
      "192.168.50.0/24\n        │\n  ┌─────┼─────┬─────┐\n[LAN-A][LAN-B][LAN-C] ... (6 subnets)",
    objective:
      "Choose a prefix that yields ≥6 subnets with ≥25 hosts each, then list each subnet's network, host range and broadcast.",
    explain:
      "Need ≥6 subnets → borrow 3 bits (2^3 = 8 subnets). New prefix = /24 + 3 = /27. A /27 gives 2^5 − 2 = 30 hosts, satisfying the 25-host requirement. Magic number = 256 − 224 = 32, so subnets increment by 32 in the last octet.",
    steps: [
      { desc: "Determine bits to borrow: 2^s ≥ 6 → s=3 → /27 (mask 255.255.255.224).", cmd: "/24 + 3 bits = /27   hosts = 2^5 - 2 = 30   magic = 32" },
      { desc: "Assign LAN-A (subnet 0).", cmd: "interface g0/0\n ip address 192.168.50.1 255.255.255.224" },
      { desc: "Assign LAN-B (subnet 1).", cmd: "interface g0/1\n ip address 192.168.50.33 255.255.255.224" },
      { desc: "Assign LAN-C (subnet 2).", cmd: "interface g0/2\n ip address 192.168.50.65 255.255.255.224" },
    ],
    verify: "show ip interface brief\nshow ip route connected",
    expected:
      "GigabitEthernet0/0  192.168.50.1   up up\nGigabitEthernet0/1  192.168.50.33  up up\nC  192.168.50.0/27 is directly connected, Gig0/0\nC  192.168.50.32/27 is directly connected, Gig0/1",
    mistakes: [
      "Choosing /28 (only 14 hosts) — fails the 25-host requirement.",
      "Forgetting the network and broadcast addresses are unusable (that's why it's 2^h − 2).",
      "Mixing up the magic number (256 − 224 = 32, not 16).",
    ],
  },
  {
    id: "L1.2",
    domain: 1,
    title: "IPv6 EUI-64 address calculation",
    scenario:
      "An interface has MAC 00:1A:2B:3C:4D:5E and is configured for EUI-64 on prefix 2001:db8:acad:1::/64. Derive the full IPv6 address.",
    diagram: "MAC 00:1A:2B:3C:4D:5E  +  prefix 2001:db8:acad:1::/64",
    objective: "Compute the 64-bit interface ID with EUI-64 and write the complete address.",
    explain:
      "EUI-64 expands a 48-bit MAC to 64 bits: split the MAC, insert FFFE in the middle, then flip the 7th bit (U/L bit) of the first byte. 0x00 → 0x02. Result interface ID = 021A:2BFF:FE3C:4D5E.",
    steps: [
      { desc: "Split MAC into two halves.", cmd: "00:1A:2B  |  3C:4D:5E" },
      { desc: "Insert FFFE in the middle.", cmd: "00:1A:2B:FF:FE:3C:4D:5E" },
      { desc: "Flip the 7th bit of the first byte (00000000 → 00000010 = 02).", cmd: "02:1A:2B:FF:FE:3C:4D:5E  →  021A:2BFF:FE3C:4D5E" },
      { desc: "Configure EUI-64 and let IOS build it.", cmd: "interface g0/0\n ipv6 address 2001:db8:acad:1::/64 eui-64" },
    ],
    verify: "show ipv6 interface g0/0",
    expected:
      "IPv6 is enabled, link-local address is FE80::21A:2BFF:FE3C:4D5E\n  Global unicast address: 2001:DB8:ACAD:1:21A:2BFF:FE3C:4D5E",
    mistakes: [
      "Forgetting to flip the 7th bit — this is the most common error.",
      "Inserting FFFF instead of FFFE.",
      "Flipping a bit in the wrong byte (it's always the first byte).",
    ],
  },
  {
    id: "L1.3",
    domain: 1,
    title: "TCP 3-way handshake analysis",
    scenario:
      "A host opens an HTTPS session to 203.0.113.10. Capture and interpret the handshake flags and sequence numbers.",
    diagram:
      "Client 10.0.0.5        Server 203.0.113.10:443\n   │── SYN ───────────────▶│\n   │◀── SYN, ACK ──────────│\n   │── ACK ───────────────▶│  (established)",
    objective: "Identify the flags, the seq/ack relationship, and confirm the session reaches ESTABLISHED.",
    explain:
      "TCP establishes state before data. SYN carries the client ISN. The server replies SYN+ACK with its own ISN and ack = client ISN+1. The client's final ACK = server ISN+1. Each SYN/FIN consumes one sequence number.",
    steps: [
      { desc: "Generate the session (e.g. open the page) and capture.", cmd: "C:\\> curl https://203.0.113.10" },
      { desc: "Filter the capture for the conversation.", cmd: "tcp.port == 443 && ip.addr == 203.0.113.10" },
      { desc: "Read the three packets' flags.", cmd: "1) [SYN]      seq=0\n2) [SYN,ACK]  seq=0 ack=1\n3) [ACK]      seq=1 ack=1" },
    ],
    verify: "netstat -ano | findstr :443",
    expected: "TCP  10.0.0.5:51544  203.0.113.10:443  ESTABLISHED",
    mistakes: [
      "Confusing the half-open SYN_SENT state with ESTABLISHED.",
      "Expecting data in the handshake — payload starts after the third packet.",
      "Thinking teardown is also 3 packets (it's a 4-way FIN exchange).",
    ],
  },

  {
    id: "L1.4",
    domain: 1,
    title: "VLSM addressing plan for HQ + 3 branches",
    scenario:
      "You are given 10.10.0.0/22 for a company with HQ (200 hosts), BR1 (100), BR2 (50), BR3 (25) and three point-to-point WAN links. Build an addressing plan that wastes as little space as possible.",
    diagram: `            10.10.0.0/22
 ┌──────────┬──────────┬──────────┐
[HQ 200]  [BR1 100]  [BR2 50]  [BR3 25]
   └──WAN1──┘ └──WAN2──┘ └──WAN3──┘  (/30 each)`,
    objective:
      "Size each subnet with the smallest prefix that fits, allocate largest-first so every block lands on its boundary, then configure the HQ and BR1 gateways.",
    explain:
      "VLSM lets each segment use a different mask. Size each segment with 2^h − 2 ≥ hosts: 200 → /24 (254), 100 → /25 (126), 50 → /26 (62), 25 → /27 (30), WAN → /30 (2). Allocating the largest block first guarantees each subsequent block starts on a valid boundary, so nothing overlaps and the free space stays contiguous.",
    steps: [
      {
        desc: "Size and allocate largest-first.",
        cmd: `NAME  SUBNET            FIRST         LAST          BROADCAST
HQ    10.10.0.0/24      10.10.0.1     10.10.0.254   10.10.0.255
BR1   10.10.1.0/25      10.10.1.1     10.10.1.126   10.10.1.127
BR2   10.10.1.128/26    10.10.1.129   10.10.1.190   10.10.1.191
BR3   10.10.1.192/27    10.10.1.193   10.10.1.222   10.10.1.223
WAN1  10.10.1.224/30    10.10.1.225   10.10.1.226   10.10.1.227
WAN2  10.10.1.228/30    10.10.1.229   10.10.1.230   10.10.1.231
WAN3  10.10.1.232/30    10.10.1.233   10.10.1.234   10.10.1.235
free: 10.10.1.236 – 10.10.3.255 (for growth)`,
      },
      {
        desc: "Configure the HQ router LAN and WAN1 interfaces.",
        cmd: `HQ(config)# interface g0/0
HQ(config-if)#  description HQ-LAN
HQ(config-if)#  ip address 10.10.0.1 255.255.255.0
HQ(config-if)# interface g0/1
HQ(config-if)#  description WAN1-to-BR1
HQ(config-if)#  ip address 10.10.1.225 255.255.255.252`,
      },
      {
        desc: "Configure BR1.",
        cmd: `BR1(config)# interface g0/0
BR1(config-if)#  ip address 10.10.1.1 255.255.255.128
BR1(config-if)# interface g0/1
BR1(config-if)#  ip address 10.10.1.226 255.255.255.252`,
      },
    ],
    verify: "show ip interface brief\nping 10.10.1.226 source 10.10.0.1",
    expected: `Interface            IP-Address      OK? Method Status  Protocol
GigabitEthernet0/0   10.10.0.1       YES manual up      up
GigabitEthernet0/1   10.10.1.225     YES manual up      up
!!!!!
Success rate is 100 percent (5/5)`,
    mistakes: [
      "Allocating smallest-first — later large subnets no longer fall on a valid boundary.",
      "Sizing 2^h ≥ hosts and forgetting the −2 (a /25 gives 126, not 128 hosts).",
      "Using a /24 for a WAN link — wastes 252 addresses (a /30, or /31 per RFC 3021, is enough).",
    ],
  },
  {
    id: "L1.5",
    domain: 1,
    title: "Python subnet & VLSM calculator (ipaddress)",
    scenario:
      "Instead of doing subnet math by hand, write a small Python tool with the standard-library ipaddress module that splits networks and builds VLSM plans — then check it against L1.1 and L1.4.",
    diagram: "needs = {HQ:200, BR1:100, ...}  ──▶  vlsm.py  ──▶  table of subnets",
    objective:
      "Use ipaddress.ip_network(), .subnets(), .hosts() and .broadcast_address to automate FLSM and VLSM calculations.",
    explain:
      "ipaddress models networks as objects: subnets(new_prefix=N) yields equal-size children (FLSM), hosts() iterates usable addresses, and ip_network() in strict mode raises an error if the address isn't on a boundary — a free sanity check. For VLSM, hosts + 2 rounded up to a power of two gives the block size, and 32 − log2(block) gives the prefix.",
    steps: [
      {
        desc: "FLSM: split a /24 into /27s (same result as lab L1.1).",
        cmd: `import ipaddress

net = ipaddress.ip_network("192.168.50.0/24")
for sn in net.subnets(new_prefix=27):
    hosts = list(sn.hosts())
    print(f"{str(sn):<18}{str(hosts[0]):<15}{str(hosts[-1]):<15}{sn.broadcast_address}")`,
      },
      {
        desc: "VLSM: allocate largest-first from a pool (vlsm.py).",
        cmd: `import ipaddress
import math

def vlsm(base, needs):
    """Allocate subnets largest-first so every block stays aligned."""
    pool = ipaddress.ip_network(base)
    cursor = pool.network_address
    plan = []
    for name, hosts in sorted(needs.items(), key=lambda kv: -kv[1]):
        prefix = 32 - math.ceil(math.log2(hosts + 2))
        net = ipaddress.ip_network(f"{cursor}/{prefix}")  # strict: must be aligned
        if not net.subnet_of(pool):
            raise ValueError(f"{name}: out of address space")
        plan.append((name, net))
        cursor = net.broadcast_address + 1
    return plan

needs = {"HQ": 200, "BR1": 100, "BR2": 50, "BR3": 25,
         "WAN1": 2, "WAN2": 2, "WAN3": 2}
for name, net in vlsm("10.10.0.0/22", needs):
    hosts = list(net.hosts())
    print(f"{name:<6}{str(net):<18}{str(hosts[0]):<14}{str(hosts[-1]):<14}{net.broadcast_address}")`,
      },
      {
        desc: "Quick membership / overlap checks in the REPL.",
        cmd: `>>> ipaddress.ip_address("10.10.1.200") in ipaddress.ip_network("10.10.1.192/27")
True
>>> ipaddress.ip_network("10.10.1.0/25").overlaps(ipaddress.ip_network("10.10.1.64/26"))
True`,
      },
    ],
    verify: "python3 vlsm.py",
    expected: `HQ    10.10.0.0/24      10.10.0.1     10.10.0.254   10.10.0.255
BR1   10.10.1.0/25      10.10.1.1     10.10.1.126   10.10.1.127
BR2   10.10.1.128/26    10.10.1.129   10.10.1.190   10.10.1.191
BR3   10.10.1.192/27    10.10.1.193   10.10.1.222   10.10.1.223
WAN1  10.10.1.224/30    10.10.1.225   10.10.1.226   10.10.1.227
...`,
    mistakes: [
      "Passing a host address like 10.10.0.5/24 to ip_network() — strict mode raises ValueError (use strict=False or ip_interface).",
      "Calling list(net.hosts()) on a huge network such as a /8 — iterate lazily instead.",
      "Forgetting that a /31 or /32 has no network/broadcast, so hosts() behaves differently.",
    ],
  },

  /* ---------------- DOMAIN 2 ---------------- */
  {
    id: "L2.1",
    domain: 2,
    title: "VLAN + 802.1Q trunk on a 2-switch topology",
    scenario:
      "Two switches connect via Gi0/1. SALES (VLAN 10) and ENG (VLAN 20) hosts exist on both. Build the VLANs and a trunk so each VLAN spans both switches.",
    diagram:
      "[PC-Sales]─fa0/2  SW1  g0/1═══trunk═══g0/1  SW2  fa0/2─[PC-Eng]\n[PC-Eng]──fa0/3                              fa0/3─[PC-Sales]",
    objective: "Create VLANs 10/20 on both switches, assign access ports, and form an 802.1Q trunk carrying both VLANs.",
    explain:
      "Access ports place a host in a single VLAN. The inter-switch link must be a trunk so it can carry tagged frames for multiple VLANs. 802.1Q tags every VLAN except the native VLAN.",
    steps: [
      { desc: "On both switches, create the VLANs.", cmd: "vlan 10\n name SALES\nvlan 20\n name ENG" },
      { desc: "Assign access ports (example SW1).", cmd: "interface fa0/2\n switchport mode access\n switchport access vlan 10\ninterface fa0/3\n switchport mode access\n switchport access vlan 20" },
      { desc: "Configure the trunk on both ends.", cmd: "interface g0/1\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk allowed vlan 10,20" },
    ],
    verify: "show vlan brief\nshow interfaces trunk",
    expected:
      "Port    Mode  Encapsulation  Status   Native vlan\nGi0/1   on    802.1q         trunking 1\nVlans allowed and active in management domain: 10,20",
    mistakes: [
      "Leaving the inter-switch link as an access port — only one VLAN would pass.",
      "Native VLAN mismatch between the two ends (CDP will warn).",
      "Pruning VLAN 10/20 off the allowed list by accident.",
    ],
  },
  {
    id: "L2.2",
    domain: 2,
    title: "RSTP root bridge manipulation",
    scenario:
      "Three switches form a triangle. The election made SW3 (oldest MAC) the root, causing suboptimal paths. Force SW1 to become root and SW2 to be the backup.",
    diagram:
      "        [SW1]\n        /    \\\n     [SW2]──[SW3]\n  goal: SW1 = root, SW2 = secondary",
    objective: "Use priority to make SW1 the root bridge for VLAN 1 and SW2 the secondary, verify port roles.",
    explain:
      "The lowest Bridge ID wins root. Bridge ID = priority + extended system ID (VLAN) + MAC. Since MAC is fixed, lower the priority on SW1 (multiples of 4096). 'root primary' sets 24576; 'root secondary' sets 28672.",
    steps: [
      { desc: "Ensure Rapid-PVST is running.", cmd: "spanning-tree mode rapid-pvst" },
      { desc: "Make SW1 the root for VLAN 1.", cmd: "SW1(config)# spanning-tree vlan 1 priority 4096" },
      { desc: "Make SW2 the secondary root.", cmd: "SW2(config)# spanning-tree vlan 1 priority 8192" },
    ],
    verify: "show spanning-tree vlan 1",
    expected:
      "SW1: This bridge is the root\n  Root ID Priority 4097\nSW3: Root port Gi0/1 (toward SW1), one Alternate (BLK) port",
    mistakes: [
      "Using a priority that isn't a multiple of 4096 (rejected by IOS).",
      "Forgetting the extended system ID adds the VLAN number (4096+1 = 4097).",
      "Changing priority on only one VLAN when PVST runs an instance per VLAN.",
    ],
  },
  {
    id: "L2.3",
    domain: 2,
    title: "EtherChannel LACP setup",
    scenario:
      "SW1 and SW2 are linked by Gi0/1 and Gi0/2. Bundle them into one logical 2-Gbps trunk using LACP to remove STP blocking and add redundancy.",
    diagram:
      "[SW1] g0/1 ═╗\n            ╠══ Po1 (LACP) ══ [SW2]\n      g0/2 ═╝",
    objective: "Create a Layer-2 EtherChannel with LACP (active/active), then trunk the port-channel.",
    explain:
      "EtherChannel aggregates links so STP sees a single logical port — no blocking, full bandwidth. LACP (802.3ad) negotiates the bundle; both ends must be active or active+passive. Member ports must share speed, duplex and VLAN settings.",
    steps: [
      { desc: "On SW1, add both members to channel-group 1 (active = LACP).", cmd: "interface range g0/1 - 2\n channel-group 1 mode active" },
      { desc: "Repeat identically on SW2.", cmd: "interface range g0/1 - 2\n channel-group 1 mode active" },
      { desc: "Configure the logical interface as a trunk.", cmd: "interface port-channel 1\n switchport mode trunk\n switchport trunk allowed vlan 10,20" },
    ],
    verify: "show etherchannel summary\nshow lacp neighbor",
    expected:
      "Group  Port-channel  Protocol   Ports\n1      Po1(SU)       LACP       Gi0/1(P) Gi0/2(P)\n(SU = Layer2, in use ; P = bundled)",
    mistakes: [
      "Setting one side 'active' and the other 'on' — mode mismatch, bundle fails.",
      "Mismatched allowed VLANs / duplex on member ports (ports go suspended).",
      "Configuring switchport settings on members instead of on Port-channel 1.",
    ],
  },

  {
    id: "L2.4",
    domain: 2,
    title: "Router-on-a-stick inter-VLAN routing",
    scenario:
      "VLAN 10 (SALES) and VLAN 20 (ENG) live on SW1. Hosts in different VLANs cannot talk. Use a single router link with 802.1Q subinterfaces to route between them, with VLAN 99 as the native VLAN.",
    diagram: `            [R1]
             │ g0/0 (.10 .20 .99 subifs)
          trunk 802.1Q
             │ g0/1
            [SW1]
       fa0/2 │   │ fa0/3
     [PC-Sales] [PC-Eng]
   192.168.10.10 192.168.20.10`,
    objective:
      "Create one subinterface per VLAN on R1, trunk the switch uplink, and verify a ping between VLANs.",
    explain:
      "A VLAN is a separate broadcast domain, so traffic between VLANs needs a Layer 3 hop. Router-on-a-stick uses one physical link as a trunk; each subinterface is bound to a VLAN with 'encapsulation dot1Q' and acts as that VLAN's default gateway. The physical interface must be 'no shutdown' and carries no IP address itself.",
    steps: [
      {
        desc: "Bring up the physical interface and create subinterfaces on R1.",
        cmd: `interface g0/0
 no shutdown
interface g0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
interface g0/0.20
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
interface g0/0.99
 encapsulation dot1Q 99 native
 ip address 192.168.99.1 255.255.255.0`,
      },
      {
        desc: "Trunk the switch port toward R1.",
        cmd: `SW1(config)# interface g0/1
SW1(config-if)#  switchport mode trunk
SW1(config-if)#  switchport trunk native vlan 99
SW1(config-if)#  switchport trunk allowed vlan 10,20,99`,
      },
      {
        desc: "Alternative on a Layer 3 switch: SVIs instead of a router.",
        cmd: `SW1(config)# ip routing
SW1(config)# interface vlan 10
SW1(config-if)#  ip address 192.168.10.1 255.255.255.0
SW1(config-if)#  no shutdown
SW1(config)# interface vlan 20
SW1(config-if)#  ip address 192.168.20.1 255.255.255.0
SW1(config-if)#  no shutdown`,
      },
    ],
    verify: "R1# show ip route connected\nR1# show interfaces g0/0.10\nPC-Sales> ping 192.168.20.10",
    expected: `C  192.168.10.0/24 is directly connected, GigabitEthernet0/0.10
C  192.168.20.0/24 is directly connected, GigabitEthernet0/0.20
C  192.168.99.0/24 is directly connected, GigabitEthernet0/0.99
  Encapsulation 802.1Q Virtual LAN, Vlan ID 10.
Reply from 192.168.20.10: bytes=32 time<1ms TTL=127`,
    mistakes: [
      "Leaving the physical g0/0 shut down — every subinterface stays down with it.",
      "Mismatching the dot1Q VLAN number and the switch VLAN (e.g. subif .10 tagged for VLAN 20).",
      "Hosts with the wrong default gateway, or the switch port left in access mode.",
    ],
  },
  {
    id: "L2.5",
    domain: 2,
    title: "CDP & LLDP neighbor discovery",
    scenario:
      "You inherit an undocumented closet. Use CDP and LLDP to map which devices connect to which ports, then disable discovery on the Internet-facing edge port.",
    diagram: `[SW2]──g0/1───g0/1──[SW1]──g0/2───[ISP edge]
                      │fa0/5            (disable CDP/LLDP here)
                   [IP Phone]`,
    objective:
      "Enable LLDP alongside CDP, read neighbor tables to build a topology, and disable both protocols on an untrusted interface.",
    explain:
      "CDP is Cisco-proprietary and on by default (60 s advertisements, 180 s holdtime). LLDP (IEEE 802.1AB) is vendor-neutral and off by default on most IOS devices (30 s / 120 s). Both are Layer 2 only, so they show directly connected neighbors. They leak model, IOS version and IP addresses, so turn them off toward untrusted networks.",
    steps: [
      { desc: "Enable LLDP globally (CDP is already on).", cmd: "SW1(config)# lldp run\nSW1(config)# cdp run" },
      {
        desc: "Disable both on the Internet edge port.",
        cmd: `SW1(config)# interface g0/2
SW1(config-if)#  no cdp enable
SW1(config-if)#  no lldp transmit
SW1(config-if)#  no lldp receive`,
      },
      { desc: "Optionally tune the timers.", cmd: "SW1(config)# cdp timer 30\nSW1(config)# lldp timer 15\nSW1(config)# lldp holdtime 60" },
      { desc: "Drill into a neighbor for its management IP and IOS version.", cmd: "SW1# show cdp neighbors g0/1 detail\nSW1# show lldp neighbors detail" },
    ],
    verify: "show cdp neighbors\nshow lldp neighbors",
    expected: `Device ID   Local Intrfce   Holdtme  Capability  Platform    Port ID
SW2         Gig 0/1         152      S I         WS-C2960    Gig 0/1
SEP0011AA   Fas 0/5         131      H P M       IP Phone    Port 1

Device ID   Local Intf   Hold-time  Capability  Port ID
SW2         Gi0/1        120        B           Gi0/1
Total entries displayed: 1`,
    mistakes: [
      "Expecting LLDP output without 'lldp run' — it's disabled by default on IOS.",
      "Disabling CDP globally and breaking IP-phone voice-VLAN discovery.",
      "Expecting to see devices two hops away — discovery is link-local only.",
    ],
  },

  /* ---------------- DOMAIN 3 ---------------- */
  {
    id: "L3.1",
    domain: 3,
    title: "OSPF multi-area configuration",
    scenario:
      "R1 (area 0) connects to R2, which is an ABR into area 1 where R3 lives. Bring up OSPF so all loopbacks are reachable end to end.",
    diagram:
      "[R1]──area 0──[R2 ABR]──area 1──[R3]\n 1.1.1.1       2.2.2.2        3.3.3.3",
    objective: "Configure OSPFv2 across two areas, set router-IDs, and confirm inter-area (O IA) routes appear.",
    explain:
      "OSPF areas reduce LSA flooding. Every non-backbone area must connect to area 0; R2 is the ABR joining area 0 and area 1, generating Type-3 summary LSAs so R1 learns area 1 routes as O IA.",
    steps: [
      { desc: "R1 in area 0.", cmd: "router ospf 1\n router-id 1.1.1.1\n network 10.0.12.0 0.0.0.3 area 0\n network 1.1.1.1 0.0.0.0 area 0" },
      { desc: "R2 is the ABR (both areas).", cmd: "router ospf 1\n router-id 2.2.2.2\n network 10.0.12.0 0.0.0.3 area 0\n network 10.0.23.0 0.0.0.3 area 1" },
      { desc: "R3 in area 1.", cmd: "router ospf 1\n router-id 3.3.3.3\n network 10.0.23.0 0.0.0.3 area 1\n network 3.3.3.3 0.0.0.0 area 1" },
    ],
    verify: "show ip ospf neighbor\nshow ip route ospf",
    expected:
      "Neighbor ID  State    Interface\n2.2.2.2      FULL/DR  Gig0/0\nO IA  3.3.3.3/32 [110/2] via 10.0.12.2",
    mistakes: [
      "Putting a non-zero area not adjacent to area 0 (discontiguous area).",
      "Wildcard mask errors in network statements (it's inverse mask, not subnet mask).",
      "MTU/timer mismatch leaving neighbors stuck in EXSTART/EXCHANGE.",
    ],
  },
  {
    id: "L3.2",
    domain: 3,
    title: "Floating static route failover",
    scenario:
      "R1 reaches 10.20.0.0/24 primarily via the MPLS link (next-hop .2) and must fail over to a backup Internet link (next-hop .6) only when MPLS drops.",
    diagram:
      "          ┌─ MPLS (.2)  primary  AD 1 ─┐\n[R1]──────┤                              ├──▶ 10.20.0.0/24\n          └─ INET (.6)  backup   AD 5 ──┘",
    objective: "Install a primary static route and a floating static backup with a higher AD.",
    explain:
      "Two static routes to the same prefix: the lower-AD route is active. The backup gets a higher AD (e.g. 5), so it stays out of the routing table until the primary's next-hop/interface becomes unreachable, then it 'floats' in.",
    steps: [
      { desc: "Primary static (default AD 1).", cmd: "ip route 10.20.0.0 255.255.255.0 192.168.1.2" },
      { desc: "Floating backup (AD 5).", cmd: "ip route 10.20.0.0 255.255.255.0 192.168.1.6 5" },
      { desc: "Test failover by shutting the primary path.", cmd: "interface g0/0\n shutdown" },
    ],
    verify: "show ip route 10.20.0.0\nshow ip route 10.20.0.0   (after shutdown)",
    expected:
      "Before: S 10.20.0.0/24 [1/0] via 192.168.1.2\nAfter : S 10.20.0.0/24 [5/0] via 192.168.1.6",
    mistakes: [
      "Giving the backup the same AD — load-shares instead of failing over.",
      "Pointing the backup out the same interface/next-hop as the primary.",
      "Expecting failover when only the remote end fails but the local link stays up (use IP SLA tracking).",
    ],
  },
  {
    id: "L3.3",
    domain: 3,
    title: "HSRP active/standby gateway",
    scenario:
      "VLAN 10 hosts need a redundant default gateway 10.0.10.1. R1 should be active (priority 110, preempt) and R2 the standby.",
    diagram:
      "[R1 pri 110]─┐            VIP 10.0.10.1\n             ├── VLAN10 hosts → gw .1\n[R2 pri 100]─┘",
    objective: "Configure HSRP group 1 with a virtual IP, set R1 priority + preempt, verify states.",
    explain:
      "HSRP presents one virtual IP/MAC as the gateway. The higher-priority router is Active; preempt lets a recovered higher-priority router reclaim Active (off by default). Hosts always point at the VIP, so failover is transparent.",
    steps: [
      { desc: "R1 — active with preempt.", cmd: "interface vlan 10\n ip address 10.0.10.2 255.255.255.0\n standby 1 ip 10.0.10.1\n standby 1 priority 110\n standby 1 preempt" },
      { desc: "R2 — standby (default priority 100).", cmd: "interface vlan 10\n ip address 10.0.10.3 255.255.255.0\n standby 1 ip 10.0.10.1" },
      { desc: "Optionally track an uplink to decrement priority.", cmd: "standby 1 track g0/1 20" },
    ],
    verify: "show standby brief",
    expected:
      "Interface Grp Pri P State   Active     Standby    Virtual IP\nVl10      1   110 P Active  local      10.0.10.3  10.0.10.1\n(R2 shows State = Standby)",
    mistakes: [
      "Forgetting 'preempt' on R1 — R2 keeps Active after R1 recovers.",
      "Different group numbers on the two routers (they never pair).",
      "Hosts using a router's real IP as gateway instead of the VIP.",
    ],
  },

  {
    id: "L3.4",
    domain: 3,
    title: "IPv6 static & default routing",
    scenario:
      "R1 (LAN 2001:db8:1::/64) and R2 (LAN 2001:db8:2::/64) share the transit link 2001:db8:12::/64. Give R1 a static route to R2's LAN, and give R2 a default route that uses R1's link-local address.",
    diagram: `[PC1]──g0/0 [R1] g0/1 ════ g0/1 [R2] g0/0──[PC2]
2001:db8:1::/64  2001:db8:12::/64   2001:db8:2::/64
          R1 g0/1 link-local = FE80::1`,
    objective:
      "Enable IPv6 routing, configure a recursive static route and a fully specified default route, and verify end-to-end reachability.",
    explain:
      "IOS does not forward IPv6 until 'ipv6 unicast-routing' is on. A recursive static route names only a global next hop. A link-local next hop is valid only on one link, so the route must also name the exit interface (fully specified). Setting a static link-local such as FE80::1 makes the next hop easy to read and to remember.",
    steps: [
      { desc: "Enable IPv6 routing on both routers.", cmd: "R1(config)# ipv6 unicast-routing\nR2(config)# ipv6 unicast-routing" },
      {
        desc: "Address R1 (including a static link-local).",
        cmd: `R1(config)# interface g0/0
R1(config-if)#  ipv6 address 2001:db8:1::1/64
R1(config-if)# interface g0/1
R1(config-if)#  ipv6 address 2001:db8:12::1/64
R1(config-if)#  ipv6 address fe80::1 link-local`,
      },
      { desc: "R1: recursive static route to R2's LAN.", cmd: "R1(config)# ipv6 route 2001:db8:2::/64 2001:db8:12::2" },
      { desc: "R2: fully specified default route via R1's link-local.", cmd: "R2(config)# ipv6 route ::/0 g0/1 fe80::1" },
      { desc: "Optional: floating backup default (AD 200).", cmd: "R2(config)# ipv6 route ::/0 2001:db8:99::1 200" },
    ],
    verify: "show ipv6 route static\nping 2001:db8:2::10 source g0/0",
    expected: `R1:
S   2001:DB8:2::/64 [1/0]
     via 2001:DB8:12::2
R2:
S   ::/0 [1/0]
     via FE80::1, GigabitEthernet0/1
!!!!!
Success rate is 100 percent (5/5)`,
    mistakes: [
      "Forgetting 'ipv6 unicast-routing' — the router acts as a host and routes nothing.",
      "Using a link-local next hop without the exit interface (IOS rejects or ignores it).",
      "Only configuring one direction — the return path needs a route too.",
    ],
  },
  {
    id: "L3.5",
    domain: 3,
    title: "OSPF DR/BDR election & cost tuning",
    scenario:
      "R1, R2 and R3 share an Ethernet segment (10.0.0.0/24). Make R1 the DR and R2 the BDR, keep R3 from ever becoming DR, fix the reference bandwidth for 10G links, and set the R1–R4 /30 link to point-to-point.",
    diagram: `   [R1]     [R2]     [R3]
    │.1      │.2      │.3
 ───┴────────┴────────┴─── 10.0.0.0/24 (broadcast)
    │
   [R1]═══p2p 10.1.14.0/30═══[R4]`,
    objective:
      "Control the DR/BDR election with priority, tune cost with the reference bandwidth, and remove the DR election from a point-to-point link.",
    explain:
      "On broadcast networks OSPF elects a DR/BDR to cut adjacencies: highest interface priority wins (default 1), then highest router ID. Priority 0 means never DR. The election does not preempt, so a running DR keeps the role until the OSPF process restarts. Cost = reference bandwidth / interface bandwidth. The 100 Mbps default makes 1G and 10G links both cost 1, so raise the reference on every router.",
    steps: [
      {
        desc: "Set priorities on the shared segment.",
        cmd: `R1(config)# interface g0/0
R1(config-if)#  ip ospf priority 255
R2(config)# interface g0/0
R2(config-if)#  ip ospf priority 100
R3(config)# interface g0/0
R3(config-if)#  ip ospf priority 0`,
      },
      {
        desc: "Raise the reference bandwidth (on all routers) and pin a cost.",
        cmd: `router ospf 1
 router-id 1.1.1.1
 auto-cost reference-bandwidth 10000
interface g0/2
 ip ospf cost 50`,
      },
      {
        desc: "Make the R1–R4 /30 point-to-point (no DR, faster adjacency).",
        cmd: `R1(config)# interface g0/1
R1(config-if)#  ip ospf network point-to-point
R4(config)# interface g0/1
R4(config-if)#  ip ospf network point-to-point`,
      },
      { desc: "Force a new election (non-preemptive!).", cmd: "R1# clear ip ospf process\nReset ALL OSPF processes? [no]: yes" },
    ],
    verify: "show ip ospf neighbor\nshow ip ospf interface brief",
    expected: `Neighbor ID   Pri  State          Dead Time  Address    Interface
2.2.2.2       100  FULL/BDR       00:00:35   10.0.0.2   Gi0/0
3.3.3.3         0  FULL/DROTHER   00:00:33   10.0.0.3   Gi0/0
4.4.4.4         0  FULL/  -       00:00:38   10.1.14.2  Gi0/1

Interface  PID Area IP Address/Mask  Cost  State Nbrs F/C
Gi0/0      1   0    10.0.0.1/24      10    DR    2/2
Gi0/1      1   0    10.1.14.1/30     10    P2P   1/1`,
    mistakes: [
      "Expecting the new priority to take effect immediately — the DR role is not preemptive.",
      "Changing the reference bandwidth on only some routers — the costs become inconsistent.",
      "Mismatching network types (broadcast vs point-to-point) — the hello/dead timers differ and the adjacency fails.",
    ],
  },

  /* ---------------- DOMAIN 4 ---------------- */
  {
    id: "L4.1",
    domain: 4,
    title: "DHCP server + relay agent",
    scenario:
      "The DHCP server pool lives on R1. Clients on R2's VLAN 30 (different subnet) must get addresses via a relay agent.",
    diagram:
      "[Clients VLAN30]──[R2 relay]───────[R1 DHCP server]\n  10.0.30.0/24   ip helper        pool LAN30",
    objective: "Build a DHCP pool on R1 and configure R2's SVI as a relay (ip helper-address) so remote clients lease addresses.",
    explain:
      "DHCP Discover/Request are broadcasts that routers don't forward. The relay agent (ip helper-address) converts them to unicast toward the server and stamps the giaddr so the server picks the right pool.",
    steps: [
      { desc: "On R1, exclude infra IPs and define the pool.", cmd: "ip dhcp excluded-address 10.0.30.1 10.0.30.10\nip dhcp pool LAN30\n network 10.0.30.0 255.255.255.0\n default-router 10.0.30.1\n dns-server 8.8.8.8" },
      { desc: "On R2, point the client SVI at the server.", cmd: "interface vlan 30\n ip address 10.0.30.1 255.255.255.0\n ip helper-address 10.0.250.1" },
      { desc: "Ensure R1 has a route back to 10.0.30.0/24.", cmd: "ip route 10.0.30.0 255.255.255.0 10.0.250.2" },
    ],
    verify: "show ip dhcp binding\nshow ip dhcp pool",
    expected:
      "IP address    Client-ID/Hardware  Lease expiration\n10.0.30.11    0100.1a2b.3c4d.5e   <date>\nPool LAN30: 1 leased / 244 available",
    mistakes: [
      "Forgetting the helper address — clients fall back to APIPA (169.254.x.x).",
      "No return route on the server to the client subnet.",
      "Not excluding the gateway/static addresses, causing IP conflicts.",
    ],
  },
  {
    id: "L4.2",
    domain: 4,
    title: "PAT (NAT overload) with verification",
    scenario:
      "A 10.0.0.0/24 LAN must reach the Internet through R1's single public interface using PAT.",
    diagram:
      "[LAN 10.0.0.0/24]──g0/0(inside)  R1  g0/1(outside) ──▶ Internet\n                    many hosts → one public IP",
    objective: "Configure PAT so all inside hosts share the outside interface IP, then verify translations.",
    explain:
      "PAT overloads one public IP by tracking unique source ports per session. An ACL identifies inside traffic; 'overload' enables port translation; interfaces are tagged inside/outside.",
    steps: [
      { desc: "Define the inside source ACL.", cmd: "access-list 1 permit 10.0.0.0 0.0.0.255" },
      { desc: "Enable PAT on the outside interface.", cmd: "ip nat inside source list 1 interface g0/1 overload" },
      { desc: "Tag the interfaces.", cmd: "interface g0/0\n ip nat inside\ninterface g0/1\n ip nat outside" },
    ],
    verify: "show ip nat translations\nshow ip nat statistics",
    expected:
      "Pro Inside global       Inside local     Outside global\ntcp 203.0.113.1:1024  10.0.0.5:51000   93.184.216.34:443\ntcp 203.0.113.1:1025  10.0.0.6:50992   93.184.216.34:443",
    mistakes: [
      "Omitting 'overload' — only one host can translate at a time (dynamic NAT).",
      "Swapping inside/outside interface designations.",
      "ACL matching the wrong subnet, so traffic is never translated.",
    ],
  },
  {
    id: "L4.3",
    domain: 4,
    title: "NTP hierarchy setup",
    scenario:
      "R1 syncs to an external time source and serves time to R2 and the switches, establishing a stratum hierarchy.",
    diagram:
      "[Internet NTP s1]──[R1 s2]──[R2 s3]──[SW s4]",
    objective: "Configure R1 as an NTP client/server and R2 as a client of R1; verify stratum and sync.",
    explain:
      "NTP forms a tree by stratum (hops from the reference clock). R1 syncs upstream (becoming stratum 2 if the source is stratum 1) and serves R2, which becomes stratum 3. Accurate clocks matter for logs, certificates and troubleshooting.",
    steps: [
      { desc: "R1 syncs to the upstream source.", cmd: "R1(config)# ntp server 129.6.15.28" },
      { desc: "R2 syncs to R1.", cmd: "R2(config)# ntp server 10.0.12.1" },
      { desc: "Optionally authenticate.", cmd: "ntp authenticate\nntp authentication-key 1 md5 S3cret\nntp trusted-key 1" },
    ],
    verify: "show ntp status\nshow ntp associations",
    expected:
      "R1: Clock is synchronized, stratum 2, reference 129.6.15.28\nR2: Clock is synchronized, stratum 3, reference 10.0.12.1\n* master (sys peer)",
    mistakes: [
      "Reading 'stratum 16' as synced — 16 means unsynchronized.",
      "Forgetting it can take several minutes for associations to reach sync.",
      "Time zone vs UTC confusion (set 'clock timezone' separately).",
    ],
  },

  {
    id: "L4.4",
    domain: 4,
    title: "Syslog + SNMPv3 monitoring (with a Python collector)",
    scenario:
      "Send R1's logs (warnings and worse) to a monitoring server at 10.0.0.50, expose read-only SNMPv3 with authentication and encryption, and run a tiny Python syslog collector to watch the messages arrive.",
    diagram: `[R1] Lo0 10.255.0.1 ──UDP 514 syslog──▶ [NMS 10.0.0.50]
                     ◀──UDP 161 SNMPv3──
                     ──UDP 162 traps────▶`,
    objective:
      "Configure syslog severity and source, SNMPv3 authPriv (SHA/AES) with a view, then confirm with snmpwalk and a socket-based syslog receiver.",
    explain:
      "Syslog severities are 0 Emergency, 1 Alert, 2 Critical, 3 Error, 4 Warning, 5 Notice, 6 Informational, 7 Debug ('Every Awesome Cisco Engineer Will Need Ice cream Daily'). 'logging trap 4' sends level 4 and every lower number. Each message starts with <PRI>, where PRI = facility × 8 + severity, and Cisco uses local7 (23) by default. SNMPv3 'priv' gives both authentication and encryption. v1/v2c send the community string in clear text.",
    steps: [
      {
        desc: "Syslog configuration.",
        cmd: `service timestamps log datetime msec localtime
logging host 10.0.0.50
logging trap warnings
logging source-interface Loopback0
logging buffered 16384 informational`,
      },
      {
        desc: "SNMPv3: view → group → user → trap host.",
        cmd: `snmp-server view CCNA-VIEW iso included
snmp-server group NMS-GRP v3 priv read CCNA-VIEW
snmp-server user nmsuser NMS-GRP v3 auth sha AuthPass123 priv aes 128 PrivPass123
snmp-server host 10.0.0.50 version 3 priv nmsuser
snmp-server enable traps snmp linkdown linkup`,
      },
      {
        desc: "Python syslog collector on the NMS (syslog_rx.py).",
        cmd: `import re
import socket
import sys

SEV = ["emerg", "alert", "crit", "err", "warning", "notice", "info", "debug"]
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 514   # <1024 needs root

sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.bind(("0.0.0.0", PORT))
print(f"listening on udp/{PORT}")
while True:
    data, (src, _) = sock.recvfrom(4096)
    msg = data.decode(errors="replace")
    m = re.match(r"<(\\d+)>", msg)
    pri = int(m.group(1)) if m else 13          # 13 = user.notice
    facility, severity = divmod(pri, 8)          # PRI = facility*8 + severity
    body = msg[m.end():] if m else msg
    print(f"{src:<15} fac={facility:<2} {SEV[severity]:<8} {body.strip()}")`,
      },
      {
        desc: "Poll the system MIB from the NMS with net-snmp.",
        cmd: `snmpwalk -v3 -l authPriv -u nmsuser \\
  -a SHA -A AuthPass123 -x AES -X PrivPass123 \\
  10.255.0.1 1.3.6.1.2.1.1`,
      },
    ],
    verify: "show logging\nshow snmp user\nR1(config)# interface g0/1 → shutdown   (generates a level-3 event)",
    expected: `Trap logging: level warnings, 12 message lines logged
    Logging to 10.0.0.50 (udp port 514, audit disabled, link up)
User name: nmsuser   Engine ID: 800000090300...
Authentication Protocol: SHA   Privacy Protocol: AES128   Group-name: NMS-GRP

python3 syslog_rx.py:
10.255.0.1      fac=23 err      45: *Dec  2 10:15:03.112: %LINK-3-UPDOWN: Interface GigabitEthernet0/1, changed state to down
snmpwalk:
SNMPv2-MIB::sysDescr.0 = STRING: Cisco IOS Software, ...`,
    mistakes: [
      "Mixing up the scale — 'logging trap 4' means 0–4, not 4–7.",
      "Using 'auth' instead of 'priv' — the SNMP traffic is authenticated but not encrypted.",
      "Local firewall on the NMS dropping UDP 514/162, or binding to port 514 without root.",
    ],
  },
  {
    id: "L4.5",
    domain: 4,
    title: "QoS classification, marking & LLQ (MQC)",
    scenario:
      "Voice calls break up when the 1 Gbps WAN link is congested. Mark RTP voice as EF at the LAN edge, then give voice a strict-priority queue and video a guaranteed share on the WAN.",
    diagram: `[IP phones/PCs]──g0/0 [R1] g0/1──WAN──▶
   input: classify + mark     output: queue (LLQ/CBWFQ)
   RTP → DSCP EF (46)        EF → priority 20%
                             AF41 → bandwidth 30%`,
    objective:
      "Build MQC class-maps and policy-maps that mark traffic on ingress and queue it on egress, then confirm the per-class counters increase.",
    explain:
      "MQC has three parts: a class-map matches traffic, a policy-map acts on each class, and service-policy applies the policy to an interface and direction. Mark close to the source (trust boundary). LLQ ('priority') gives voice a policed strict-priority queue for low delay and jitter. CBWFQ ('bandwidth') guarantees a minimum share. Common DSCP values: EF = 46 (voice), AF41 = 34 (video), CS3 = 24 (signaling), 0 = best effort.",
    steps: [
      {
        desc: "Classify voice RTP by port range and mark it EF on ingress.",
        cmd: `ip access-list extended VOICE-RTP
 permit udp any any range 16384 32767
class-map match-any VOICE-IN
 match access-group name VOICE-RTP
policy-map MARK-IN
 class VOICE-IN
  set dscp ef
interface g0/0
 service-policy input MARK-IN`,
      },
      {
        desc: "Queue on egress by DSCP.",
        cmd: `class-map match-any VOICE
 match dscp ef
class-map match-any VIDEO
 match dscp af41
policy-map WAN-OUT
 class VOICE
  priority percent 20
 class VIDEO
  bandwidth percent 30
 class class-default
  fair-queue
interface g0/1
 service-policy output WAN-OUT`,
      },
      {
        desc: "Generate test traffic marked EF from a Linux host (TOS = DSCP << 2 = 184).",
        cmd: "iperf3 -c 203.0.113.20 -u -b 2M --tos 184 -t 30",
      },
    ],
    verify: "show policy-map interface g0/1 output\nshow class-map",
    expected: `GigabitEthernet0/1
  Service-policy output: WAN-OUT
    Class-map: VOICE (match-any)
      15320 packets, 3293800 bytes
      Match: dscp ef (46)
      Priority: 20% (200000 kbps), burst bytes 5000000, b/w exceed drops: 0
    Class-map: VIDEO (match-any)
      Match: dscp af41 (34)
      bandwidth 30% (300000 kbps)
    Class-map: class-default (match-any)`,
    mistakes: [
      "Applying the queuing policy inbound — queuing only works in the output direction.",
      "Giving the priority queue too much bandwidth (>33%) and starving other traffic.",
      "Trusting markings from end hosts, which lets any PC mark all its traffic as EF.",
    ],
  },

  /* ---------------- DOMAIN 5 ---------------- */
  {
    id: "L5.1",
    domain: 5,
    title: "Extended ACL for traffic filtering",
    scenario:
      "Permit the 10.0.10.0/24 LAN to reach web (HTTP/HTTPS) and DNS, deny it from the 10.0.99.0/24 server VLAN, and allow everything else out.",
    diagram:
      "[LAN 10.0.10.0/24]──R1 g0/0(in)──▶ [web/dns OK]  ✗[10.0.99.0/24]",
    objective: "Write a named extended ACL and apply it inbound on the LAN interface (close to source).",
    explain:
      "Extended ACLs match source, destination, protocol and port, so they belong close to the source to drop unwanted traffic early. Order matters (top-down, first match wins) and there is an implicit deny at the end.",
    steps: [
      { desc: "Build the named extended ACL.", cmd: "ip access-list extended LAN10_OUT\n deny ip 10.0.10.0 0.0.0.255 10.0.99.0 0.0.0.255\n permit tcp 10.0.10.0 0.0.0.255 any eq 80\n permit tcp 10.0.10.0 0.0.0.255 any eq 443\n permit udp 10.0.10.0 0.0.0.255 any eq 53\n permit ip 10.0.10.0 0.0.0.255 any" },
      { desc: "Apply it inbound on the LAN side.", cmd: "interface g0/0\n ip access-group LAN10_OUT in" },
    ],
    verify: "show access-lists LAN10_OUT\nshow ip interface g0/0",
    expected:
      "Extended IP access list LAN10_OUT\n 10 deny ip 10.0.10.0 ... 10.0.99.0 ... (24 matches)\n 20 permit tcp 10.0.10.0 ... eq www (812 matches)\nInbound access list is LAN10_OUT",
    mistakes: [
      "Placing the 'permit ip ... any' before the deny — the deny never triggers.",
      "Applying the extended ACL near the destination instead of the source.",
      "Forgetting DNS uses UDP/53 (and sometimes TCP/53).",
    ],
  },
  {
    id: "L5.2",
    domain: 5,
    title: "Port security with sticky MACs",
    scenario:
      "Access port fa0/5 should allow only the first learned device, remember it across reboots, and shut down on violation.",
    diagram: "[Authorized PC]──fa0/5  SW  ✗ rogue hub/switch blocked",
    objective: "Enable port security with sticky learning, max 1 MAC, and shutdown violation mode; verify.",
    explain:
      "Sticky MAC dynamically learns the connected device's MAC and writes it into running-config, so it survives reloads once saved. Shutdown mode err-disables the port on violation, the most secure option.",
    steps: [
      { desc: "Make the port a static access port.", cmd: "interface fa0/5\n switchport mode access\n switchport access vlan 10" },
      { desc: "Enable port security with sticky learning.", cmd: " switchport port-security\n switchport port-security maximum 1\n switchport port-security mac-address sticky\n switchport port-security violation shutdown" },
      { desc: "Recover an err-disabled port if it trips.", cmd: "interface fa0/5\n shutdown\n no shutdown" },
    ],
    verify: "show port-security interface fa0/5\nshow port-security address",
    expected:
      "Port Security        : Enabled\nViolation Mode       : Shutdown\nMaximum MAC Addresses: 1\nSticky MAC Addresses : 1   (0011.2233.4455 VLAN 10)",
    mistakes: [
      "Leaving the port in dynamic/trunk mode — port-security needs a static access (or trunk) port.",
      "Forgetting to 'write memory', so sticky entries are lost on reload.",
      "Not knowing a shutdown violation requires manual (or errdisable recovery) to restore.",
    ],
  },
  {
    id: "L5.3",
    domain: 5,
    title: "SSH hardening checklist",
    scenario:
      "Replace Telnet with SSHv2 on R1: create a local admin, generate keys, restrict VTY lines, and add a banner.",
    diagram: "[Admin]──SSH(22, encrypted)──▶ R1   ✗ Telnet(23) denied",
    objective: "Harden remote management to SSHv2-only with local authentication and a login banner.",
    explain:
      "SSH encrypts the management session, unlike Telnet. SSH requires a hostname, a domain name (to name the RSA key), an RSA key of at least 1024 bits (768 won't allow v2), and a login method. Restricting VTY 'transport input ssh' disables Telnet.",
    steps: [
      { desc: "Set identity and a local user.", cmd: "hostname R1\nip domain-name lab.local\nusername admin privilege 15 secret S3cret!" },
      { desc: "Generate keys and force SSHv2.", cmd: "crypto key generate rsa modulus 2048\nip ssh version 2" },
      { desc: "Lock the VTY lines to SSH with local login.", cmd: "line vty 0 4\n transport input ssh\n login local\n exec-timeout 5 0" },
      { desc: "Add a legal banner and protect privileged mode.", cmd: "enable secret S3cret!\nservice password-encryption\nbanner motd #Authorized access only#" },
    ],
    verify: "show ip ssh\nshow ssh",
    expected:
      "SSH Enabled - version 2.0\nAuthentication timeout: 120 secs; Authentication retries: 3\nConnection Version Encryption  State        Username\n0          2.0     aes256-ctr   Session started admin",
    mistakes: [
      "Skipping 'ip domain-name' — RSA key generation fails.",
      "Using a 512/768-bit modulus, which can't support SSHv2.",
      "Leaving 'transport input all/telnet', so Telnet still works.",
    ],
  },

  {
    id: "L5.4",
    domain: 5,
    title: "DHCP snooping + Dynamic ARP Inspection",
    scenario:
      "A user plugged a home router into an access port and handed out bogus leases, and someone else is ARP-spoofing the gateway. Harden VLAN 10 on SW1 so only the real DHCP server answers and only ARP that matches a valid lease gets through.",
    diagram: `            [R1 DHCP / GW 192.168.10.1]
                   │ g0/1 (TRUSTED)
                 [SW1]
     fa0/2 │      fa0/3 │      fa0/4 │  (untrusted)
       [PC-A]     [PC-B]    [Rogue DHCP ✗]`,
    objective:
      "Enable DHCP snooping on VLAN 10, trust only the uplink, rate-limit access ports, and enable DAI with extra validation checks.",
    explain:
      "DHCP snooping classifies ports as trusted or untrusted. It drops server messages (OFFER/ACK) that arrive on untrusted ports and builds a binding table of MAC, IP, VLAN and port from valid leases. DAI checks every ARP packet on untrusted ports against that table and drops replies that don't match, which stops ARP-poisoning man-in-the-middle attacks. Configure DHCP snooping before DAI, because DAI depends on its binding table.",
    steps: [
      {
        desc: "Enable DHCP snooping for VLAN 10.",
        cmd: `SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10
SW1(config)# no ip dhcp snooping information option`,
      },
      {
        desc: "Trust the uplink; rate-limit access ports.",
        cmd: `SW1(config)# interface g0/1
SW1(config-if)#  ip dhcp snooping trust
SW1(config-if)#  ip arp inspection trust
SW1(config)# interface range fa0/1 - 24
SW1(config-if-range)#  ip dhcp snooping limit rate 10`,
      },
      {
        desc: "Enable DAI with source/destination MAC and IP validation.",
        cmd: `SW1(config)# ip arp inspection vlan 10
SW1(config)# ip arp inspection validate src-mac dst-mac ip`,
      },
      {
        desc: "Static-IP hosts need an ARP ACL (they have no DHCP binding).",
        cmd: `arp access-list STATIC-HOSTS
 permit ip host 192.168.10.5 mac host 0050.56aa.bb05
ip arp inspection filter STATIC-HOSTS vlan 10`,
      },
    ],
    verify: "show ip dhcp snooping\nshow ip dhcp snooping binding\nshow ip arp inspection statistics vlan 10",
    expected: `Switch DHCP snooping is enabled
DHCP snooping is operational on following VLANs: 10
Interface      Trusted  Allow option  Rate limit (pps)
GigabitEthernet0/1  yes  yes          unlimited

MacAddress         IpAddress      Lease(sec) Type          VLAN Interface
00:50:56:AA:BB:01  192.168.10.11  86113      dhcp-snooping 10   FastEthernet0/2

Vlan  Forwarded  Dropped  DHCP Drops  ACL Drops
 10   412        37       37          0`,
    mistakes: [
      "Forgetting to trust the uplink — legitimate OFFERs are dropped and no client gets an address.",
      "Leaving option 82 insertion on with an IOS DHCP server that rejects it (clients stuck in DISCOVER).",
      "Enabling DAI before snooping has bindings, or without an ARP ACL for static hosts, which cuts them off.",
    ],
  },
  {
    id: "L5.5",
    domain: 5,
    title: "AAA with RADIUS and local fallback",
    scenario:
      "Centralize admin logins on R1 against a RADIUS server (10.0.0.60). If the server is unreachable, admins must still get in with a local account. Accounting must record every exec session.",
    diagram: `[Admin]──SSH──▶ [R1] ──UDP 1812/1813──▶ [RADIUS/ISE 10.0.0.60]
                  │
            fallback: local user DB`,
    objective:
      "Enable AAA, define a RADIUS server group, build named method lists with local fallback, and apply them to the VTY lines without locking yourself out.",
    explain:
      "AAA = Authentication (who are you), Authorization (what may you do), Accounting (what did you do). A method list is tried in order. The next method is used only on an ERROR such as a server timeout, never on a FAIL (a reject). RADIUS (UDP 1812/1813) encrypts only the password. TACACS+ (TCP 49) encrypts the whole payload and separates the three A's, so it's the usual choice for device administration.",
    steps: [
      {
        desc: "Create the local fallback account FIRST (avoid lockout).",
        cmd: "R1(config)# username admin privilege 15 algorithm-type scrypt secret Str0ngP@ss",
      },
      {
        desc: "Enable AAA and define the RADIUS server + group.",
        cmd: `aaa new-model
radius server ISE
 address ipv4 10.0.0.60 auth-port 1812 acct-port 1813
 key R4diusK3y
aaa group server radius ISE-GRP
 server name ISE
ip radius source-interface Loopback0`,
      },
      {
        desc: "Method lists: RADIUS first, local on error; console stays local.",
        cmd: `aaa authentication login VTY-AUTH group ISE-GRP local
aaa authorization exec VTY-AUTH group ISE-GRP local
aaa accounting exec default start-stop group ISE-GRP
aaa authentication login CON-AUTH local`,
      },
      {
        desc: "Apply to the lines.",
        cmd: `line vty 0 4
 login authentication VTY-AUTH
 authorization exec VTY-AUTH
 transport input ssh
line con 0
 login authentication CON-AUTH`,
      },
    ],
    verify: "test aaa group ISE-GRP admin Str0ngP@ss new-code\nshow aaa servers\nshow aaa sessions",
    expected: `User successfully authenticated

RADIUS: id 1, priority 1, host 10.0.0.60, auth-port 1812, acct-port 1813
     State: current UP, duration 3412s, previous duration 0s
     Authen: request 14, timeouts 0, failover 0, ...`,
    mistakes: [
      "Typing 'aaa new-model' before creating a local user — new sessions may be locked out.",
      "Expecting a RADIUS reject to fall through to 'local' — fallback only happens when the server is unreachable.",
      "Mismatched shared key between router and server — every request silently times out.",
    ],
  },

  /* ---------------- DOMAIN 6 ---------------- */
  {
    id: "L6.1",
    domain: 6,
    title: "REST API GET request walkthrough",
    scenario:
      "Authenticate to a controller's REST API over HTTPS, request a token, then GET the device inventory and parse the JSON.",
    diagram: "[Client/curl]──HTTPS 443──▶ [Controller REST API] → JSON",
    objective: "Perform token auth (POST) then a resource read (GET), and interpret status codes + JSON.",
    explain:
      "REST is stateless: each call carries auth (here a token from the auth endpoint). GET reads a resource and returns 200 with a JSON body. The client parses keys to extract values — no CLI scraping.",
    steps: [
      { desc: "Request an auth token (POST with Basic auth).", cmd: "curl -k -X POST https://dnac/dna/system/api/v1/auth/token \\\n  -u admin:S3cret!" },
      { desc: "Use the token to GET network devices.", cmd: "curl -k -X GET https://dnac/dna/intent/api/v1/network-device \\\n  -H \"X-Auth-Token: <TOKEN>\" -H \"Accept: application/json\"" },
      { desc: "Read the JSON response body.", cmd: '{ "response": [ { "hostname": "R1",\n  "managementIpAddress": "10.0.0.1",\n  "softwareVersion": "17.6" } ] }' },
    ],
    verify: "echo $?   # curl exit status; inspect HTTP status header",
    expected:
      "HTTP/1.1 200 OK\nContent-Type: application/json\n(401 Unauthorized would mean a bad/expired token)",
    mistakes: [
      "Reusing an expired token (401) — re-auth to refresh it.",
      "Sending GET to a POST-only endpoint (405 Method Not Allowed).",
      "Forgetting the Accept/Content-Type headers, getting XML or an error.",
    ],
  },
  {
    id: "L6.2",
    domain: 6,
    title: "Ansible playbook for interface config",
    scenario:
      "Use an agentless Ansible playbook to push an interface description and 'no shutdown' to a group of IOS switches defined in inventory.",
    diagram: "[Ansible control node]──SSH──▶ [switches group] (idempotent)",
    objective: "Read an inventory, target a host group, and apply IOS config with the ios_config module.",
    explain:
      "Ansible is agentless and connects over SSH. The inventory lists hosts/groups; a playbook maps tasks (modules) to those hosts. ios_config is idempotent — re-running it makes no change if the device already matches.",
    steps: [
      { desc: "Define the inventory.", cmd: "# inventory.ini\n[switches]\nsw1 ansible_host=10.0.0.11\nsw2 ansible_host=10.0.0.12\n\n[switches:vars]\nansible_network_os=ios\nansible_connection=network_cli" },
      { desc: "Write the playbook.", cmd: "- name: Configure access interface\n  hosts: switches\n  gather_facts: no\n  tasks:\n    - name: set description + enable\n      ios_config:\n        parents: interface Gi0/1\n        lines:\n          - description USER-ACCESS\n          - no shutdown" },
      { desc: "Run it.", cmd: "ansible-playbook -i inventory.ini intf.yml" },
    ],
    verify: "ansible switches -i inventory.ini -m ios_command -a \"commands='show run interface Gi0/1'\"",
    expected:
      "PLAY [Configure access interface]\nTASK [set description + enable] changed: [sw1]\nchanged: [sw2]\nPLAY RECAP  sw1 : ok=1 changed=1   sw2 : ok=1 changed=1",
    mistakes: [
      "Bad YAML indentation (YAML is whitespace-sensitive — spaces, never tabs).",
      "Wrong ansible_network_os/connection for network devices.",
      "Expecting 'changed' every run — idempotent tasks report 'ok' when already compliant.",
    ],
  },
  {
    id: "L6.3",
    domain: 6,
    title: "NETCONF get-config example",
    scenario:
      "Enable NETCONF on an IOS-XE device and retrieve the running interface configuration as XML over SSH port 830.",
    diagram: "[Client (ncclient)]──NETCONF/SSH 830──▶ [IOS-XE] → XML",
    objective: "Turn on NETCONF, open a session, and issue a <get-config> filtered to interfaces.",
    explain:
      "NETCONF is a model-driven protocol (YANG data models) running over SSH port 830 with XML payloads and transactional edits. <get-config> reads a datastore (running); a subtree filter narrows the result to interfaces.",
    steps: [
      { desc: "Enable the NETCONF server on the device.", cmd: "Device(config)# netconf-yang" },
      { desc: "Send a get-config with an interface filter.", cmd: "<rpc message-id=\"1\">\n <get-config>\n  <source><running/></source>\n  <filter>\n   <interfaces xmlns=\"urn:ietf:params:xml:ns:yang:ietf-interfaces\"/>\n  </filter>\n </get-config>\n</rpc>" },
      { desc: "Example with Python ncclient.", cmd: "from ncclient import manager\nm = manager.connect(host='10.0.0.1', port=830,\n  username='admin', password='S3cret!', hostkey_verify=False)\nprint(m.get_config(source='running').data_xml)" },
    ],
    verify: "show platform software yang-management process\nshow netconf-yang sessions",
    expected:
      "nesd : Running\nncsshd : Running\nsession-id  transport  username\n  20        netconf-ssh  admin",
    mistakes: [
      "Connecting to port 22 instead of 830.",
      "Forgetting to enable 'netconf-yang' first.",
      "Malformed XML / wrong YANG namespace in the filter.",
    ],
  },
  {
    id: "L6.4",
    domain: 6,
    title: "RESTCONF CRUD with Python requests",
    scenario:
      "Enable RESTCONF on an IOS-XE router, read its interfaces as JSON, then create a loopback with PUT and delete it again, all from a Python script.",
    diagram: `[Python requests]──HTTPS 443──▶ [IOS-XE /restconf/data]
   GET    ietf-interfaces:interfaces          → 200 + JSON
   PUT    .../interface=Loopback100           → 201 / 204
   DELETE .../interface=Loopback100           → 204`,
    objective:
      "Map HTTP verbs to CRUD operations on a YANG-modeled resource, and handle status codes and JSON correctly.",
    explain:
      "RESTCONF exposes the same YANG models as NETCONF, but over HTTPS with JSON or XML bodies. The URL path follows the YANG tree (module:container/list=key). The CRUD mapping is POST = create, GET = read, PUT = create or replace, PATCH = merge, DELETE = remove. The media type must be application/yang-data+json, not plain application/json.",
    steps: [
      {
        desc: "Enable RESTCONF and its HTTPS transport on the device.",
        cmd: `Router(config)# username admin privilege 15 secret S3cret!
Router(config)# ip http secure-server
Router(config)# ip http authentication local
Router(config)# restconf`,
      },
      {
        desc: "Read interfaces (restconf_demo.py, part 1).",
        cmd: `import requests
import urllib3

urllib3.disable_warnings()                    # lab only: self-signed cert
BASE = "https://10.0.0.1/restconf/data"
HDRS = {"Accept": "application/yang-data+json",
        "Content-Type": "application/yang-data+json"}
AUTH = ("admin", "S3cret!")

r = requests.get(f"{BASE}/ietf-interfaces:interfaces",
                 headers=HDRS, auth=AUTH, verify=False, timeout=10)
r.raise_for_status()
for intf in r.json()["ietf-interfaces:interfaces"]["interface"]:
    print(f"{intf['name']:<24} enabled={intf['enabled']}")`,
      },
      {
        desc: "Create (PUT) and delete a loopback (part 2).",
        cmd: `URL = f"{BASE}/ietf-interfaces:interfaces/interface=Loopback100"
payload = {
    "ietf-interfaces:interface": {
        "name": "Loopback100",
        "type": "iana-if-type:softwareLoopback",
        "enabled": True,
        "ietf-ip:ipv4": {
            "address": [{"ip": "10.100.100.1", "netmask": "255.255.255.255"}]
        },
    }
}
r = requests.put(URL, headers=HDRS, auth=AUTH, json=payload, verify=False, timeout=10)
print("PUT", r.status_code)      # 201 Created (204 if it already existed)

r = requests.delete(URL, headers=HDRS, auth=AUTH, verify=False, timeout=10)
print("DELETE", r.status_code)   # 204 No Content`,
      },
      {
        desc: "The same GET with curl.",
        cmd: `curl -k -u admin:S3cret! \\
  -H "Accept: application/yang-data+json" \\
  https://10.0.0.1/restconf/data/ietf-interfaces:interfaces`,
      },
    ],
    verify: "python3 restconf_demo.py\nRouter# show ip interface brief | include Loopback100",
    expected: `GigabitEthernet1         enabled=True
GigabitEthernet2         enabled=False
PUT 201
DELETE 204`,
    mistakes: [
      "Sending Content-Type application/json — IOS-XE replies 415 Unsupported Media Type.",
      "Using POST on an existing resource (409 Conflict) when PUT or PATCH was intended.",
      "Leaving verify=False and hard-coded passwords in production scripts — use real certificates and environment variables or a vault.",
    ],
  },
  {
    id: "L6.5",
    domain: 6,
    title: "Netmiko: config backup + bulk change script",
    scenario:
      "Every night you must back up the running config of all access switches, flag interfaces that are down, and push a standard NTP/banner change, without logging into each box by hand.",
    diagram: `[netmiko script]──SSH 22──▶ sw1, sw2, sw3 ...
     ├─ backups/2026-12-02/sw1.cfg
     ├─ report: down interfaces (TextFSM parsed)
     └─ send_config_set([...]) + save_config()`,
    objective:
      "Use Netmiko to open SSH sessions, run show commands, parse the output into structured data with TextFSM, push a configuration set, and save it.",
    explain:
      "Netmiko wraps Paramiko SSH and handles device prompts, paging and config mode for you. send_command() returns raw text. With use_textfsm=True, the ntc-templates library parses it into a list of dicts, so you never have to screen-scrape. send_config_set() enters config mode, applies the lines and exits. Keep credentials out of the source code by using getpass or environment variables.",
    steps: [
      { desc: "Install the libraries.", cmd: "python3 -m pip install netmiko ntc-templates" },
      {
        desc: "Backup + health report (netbackup.py).",
        cmd: `import os
from datetime import date
from getpass import getpass
from pathlib import Path

from netmiko import ConnectHandler

USER = os.environ.get("NET_USER", "admin")
PASS = os.environ.get("NET_PASS") or getpass("SSH password: ")
HOSTS = ["10.0.0.11", "10.0.0.12", "10.0.0.13"]

outdir = Path("backups") / date.today().isoformat()
outdir.mkdir(parents=True, exist_ok=True)

for host in HOSTS:
    dev = {"device_type": "cisco_ios", "host": host,
           "username": USER, "password": PASS}
    with ConnectHandler(**dev) as conn:
        name = conn.find_prompt().rstrip("#>")
        (outdir / f"{name}.cfg").write_text(conn.send_command("show running-config"))

        intfs = conn.send_command("show ip interface brief", use_textfsm=True)
        down = [i["interface"] for i in intfs if i["status"] == "down"]
        print(f"{name:<8} saved  down={down or 'none'}")`,
      },
      {
        desc: "Push a standard change to each device (add inside the loop).",
        cmd: `        changes = [
            "ntp server 10.0.0.123",
            "banner motd ^Authorized access only^",
        ]
        print(conn.send_config_set(changes))
        conn.save_config()            # copy run start`,
      },
    ],
    verify: "python3 netbackup.py\nls backups/$(date +%F)/",
    expected: `SW1      saved  down=['GigabitEthernet0/3', 'GigabitEthernet0/4']
SW2      saved  down=none
SW3      saved  down=['GigabitEthernet0/24']

SW1.cfg  SW2.cfg  SW3.cfg`,
    mistakes: [
      "Wrong device_type (e.g. 'cisco_xe' vs 'cisco_ios' vs 'cisco_nxos') — prompts aren't recognised and the script times out.",
      "Expecting dicts from use_textfsm when no template matches — you get the raw string back.",
      "Pushing changes without save_config(), so they are lost on reload.",
    ],
  },
];
