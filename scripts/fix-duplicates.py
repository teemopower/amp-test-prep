#!/usr/bin/env python3
"""Coordinator fixes after global verification (2026-11-28):
- 6 AMP-IIIK questions rewritten from compressor-section duplicates to
  bleed-air / turbine-air-system topics (grounded in FAA-H-8083-32 Ch. 1 & 3).
- AMA-IIK-031 rewritten (was an exact stem dup of GEN-IA-051 "What is a relay?").
- AMP-IIIG-007 rewritten (was an exact stem dup of AMA-IIF-005 "What is viscosity?").
- AMP-IIII-002 rewritten (was an exact stem dup of AMA-IIJ-004 "What is vapor lock?").
- AMP-IIIL-002 rewritten: old version had a WRONG correct answer (lead-pencil
  marking "creates an electrical path" — false; the real hazard is absorption /
  embrittlement). Replaced with a thrust-reverser question (Ch. 3).
- AMP-IIIL-009 rewritten (was a near-verbatim dup of AMP-IIIJ-055 muffler failures).
Applies to the partial files; re-run scripts/verify-content.py --merge afterwards.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

FIXES = {
    # (partial file, question id): new question dict
    ("ama-2.json", "AMA-IIK-031"): {
        "id": "AMA-IIK-031", "test": "airframe",
        "area": "Aircraft Electrical Systems", "areaCode": "AM.II.K",
        "stem": "Why are relays used in aircraft electrical systems?",
        "options": ["To step voltage up and down for starting",
                    "To control the flow of large currents using a small control current",
                    "To store electrical energy for later use"],
        "correctIndex": 1,
        "explanation": "Relays control the flow of large currents using a small current: a low-power DC circuit activates the relay to switch large AC currents on and off — for example, a low-voltage DC battery circuit can switch a 110-volt three-phase AC circuit. There is no electrical connection inside the relay between the two circuits; the link is magnetic and mechanical. A relay is also subject to dropout under low system voltage conditions.",
        "citation": "FAA-H-8083-31, Ch. 9",
    },
    ("amp-3.json", "AMP-IIIG-007"): {
        "id": "AMP-IIIG-007", "test": "powerplant",
        "area": "Engine Lubrication Systems", "areaCode": "AM.III.G",
        "stem": "What does the viscosity index of an oil indicate?",
        "options": ["The oil's flash point temperature",
                    "The weight of the oil per gallon",
                    "The effect of temperature changes on the oil's viscosity"],
        "correctIndex": 2,
        "explanation": "The viscosity index is a number that indicates the effect of temperature changes on the viscosity of the oil. When oil has a low viscosity index, a rise in temperature causes a relatively large change in viscosity and the oil becomes thin; oil with a high viscosity index shows only small changes in viscosity over temperature changes.",
        "citation": "FAA-H-8083-32, Ch. 6",
    },
    ("amp-1.json", "AMP-IIII-002"): {
        "id": "AMP-IIII-002", "test": "powerplant",
        "area": "Engine Fuel and Fuel Metering Systems", "areaCode": "AM.III.I",
        "stem": "What are the three general causes of vapor lock in an aircraft fuel system?",
        "options": ["Lowering of the pressure on the fuel, high fuel temperatures, and excessive fuel turbulence",
                    "Water contamination, low fuel octane, and dirty fuel filters",
                    "High altitude, cold fuel, and low engine rpm"],
        "correctIndex": 0,
        "explanation": "The handbook names three general causes of vapor lock: the lowering of the pressure on the fuel, high fuel temperatures, and excessive fuel turbulence. Fuel systems should be designed so vapor lock cannot take place: fuel lines are kept away from sources of heat, sharp bends and steep rises are avoided, and fuel volatility is controlled in manufacture.",
        "citation": "FAA-H-8083-32, Ch. 2",
    },
    ("amp-3.json", "AMP-IIIK-001"): {
        "id": "AMP-IIIK-001", "test": "powerplant",
        "area": "Turbine Engine Air Systems", "areaCode": "AM.III.K",
        "stem": "Which of the following are current applications of compressor bleed air?",
        "options": ["Fuel heating, oil cooling, and propeller deicing only",
                    "Cabin pressurization, heating, and cooling; deicing and anti-icing equipment; pneumatic starting of engines; and auxiliary drive units",
                    "Thrust reverser operation and flap actuation"],
        "correctIndex": 1,
        "explanation": "The handbook lists four current applications of bleed air: cabin pressurization, heating, and cooling; deicing and anti-icing equipment; pneumatic starting of engines; and auxiliary drive units. Another function of compressor bleed air is the operation of vortex dissipaters.",
        "citation": "FAA-H-8083-32, Ch. 1",
    },
    ("amp-3.json", "AMP-IIIK-002"): {
        "id": "AMP-IIIK-002", "test": "powerplant",
        "area": "Turbine Engine Air Systems", "areaCode": "AM.III.K",
        "stem": "What is the purpose of a vortex dissipater on a gas turbine engine?",
        "options": ["To cool the turbine blades with outside air",
                    "To mix fuel and air in the combustion chamber",
                    "To blow a high-velocity stream of compressor bleed air that destroys vortices which would suck debris from the ground into low pod-mounted engines"],
        "correctIndex": 2,
        "explanation": "A vortex dissipater supplies a high-velocity stream of compressor bleed air blown from a nozzle into an area where vortices are likely to form. The dissipater destroys the vortices that would otherwise suck debris from the ground into engines mounted in pods that are low to the ground.",
        "citation": "FAA-H-8083-32, Ch. 1",
    },
    ("amp-3.json", "AMP-IIIK-006"): {
        "id": "AMP-IIIK-006", "test": "powerplant",
        "area": "Turbine Engine Air Systems", "areaCode": "AM.III.K",
        "stem": "Why is compressor bleed air sent through an air conditioning unit before it enters the cabin?",
        "options": ["Because the excess heat would be uncomfortable or detrimental to the cabin",
                    "To increase the air pressure for cabin pressurization",
                    "To filter oil vapor out of the air"],
        "correctIndex": 0,
        "explanation": "Bleed air used for cabin pressurization is sent through an air conditioning unit before it enters the cabin, because the excess heat of the bleed air would be uncomfortable or detrimental to the cabin and its occupants.",
        "citation": "FAA-H-8083-32, Ch. 1",
    },
    ("amp-3.json", "AMP-IIIK-008"): {
        "id": "AMP-IIIK-008", "test": "powerplant",
        "area": "Turbine Engine Air Systems", "areaCode": "AM.III.K",
        "stem": "How is warm bleed air used for anti-icing on a turbofan engine inlet?",
        "options": ["It is sprayed over the outside of the inlet lip",
                    "It is drawn from the engine and circulated on the inside of the inlet lip",
                    "It is mixed with the fuel before combustion"],
        "correctIndex": 1,
        "explanation": "Warm bleed air is drawn from the engine and circulated on the inside of the inlet lip for anti-icing, preventing ice from forming on the leading edge of the inlet and breaking loose into the engine. The fan hub or spinner is likewise heated by warm air or made conical.",
        "citation": "FAA-H-8083-32, Ch. 3",
    },
    ("amp-3.json", "AMP-IIIK-015"): {
        "id": "AMP-IIIK-015", "test": "powerplant",
        "area": "Turbine Engine Air Systems", "areaCode": "AM.III.K",
        "stem": "From where in the engine is bleed air taken?",
        "options": ["From the turbine exhaust",
                    "From the accessory gearbox",
                    "From the compressor section"],
        "correctIndex": 2,
        "explanation": "Bleed air is compressor bleed air: air taken from the compressor section of the gas turbine engine. It is used for cabin pressurization, heating, and cooling, deicing and anti-icing, pneumatic engine starting, and auxiliary drive units.",
        "citation": "FAA-H-8083-32, Ch. 1",
    },
    ("amp-3.json", "AMP-IIIK-021"): {
        "id": "AMP-IIIK-021", "test": "powerplant",
        "area": "Turbine Engine Air Systems", "areaCode": "AM.III.K",
        "stem": "What powers an auxiliary drive unit (ADU) on a gas turbine engine?",
        "options": ["Compressor bleed air",
                    "Exhaust gas pressure",
                    "The engine starter motor"],
        "correctIndex": 0,
        "explanation": "Auxiliary drive units are listed in the handbook among the current applications of compressor bleed air, along with cabin pressurization, heating, and cooling, deicing and anti-icing equipment, and pneumatic starting of engines.",
        "citation": "FAA-H-8083-32, Ch. 1",
    },
    ("amp-3.json", "AMP-IIIL-002"): {
        "id": "AMP-IIIL-002", "test": "powerplant",
        "area": "Engine Exhaust and Reverser Systems", "areaCode": "AM.III.L",
        "stem": "Into what two categories can most thrust reverser systems be divided?",
        "options": ["Hydraulic and electric",
                    "Mechanical-blockage and aerodynamic-blockage",
                    "Clamshell and bucket only"],
        "correctIndex": 1,
        "explanation": "Most thrust reverser systems can be divided into two categories: mechanical-blockage and aerodynamic-blockage. Mechanical blockage places an obstruction such as an inverted cone, half-sphere, or clamshell in the exhaust gas stream to divert it in the reverse direction; aerodynamic blockage uses a translating cowl, blocker doors, and cascade vanes to redirect fan airflow forward.",
        "citation": "FAA-H-8083-32, Ch. 3",
    },
    ("amp-3.json", "AMP-IIIL-009"): {
        "id": "AMP-IIIL-009", "test": "powerplant",
        "area": "Engine Exhaust and Reverser Systems", "areaCode": "AM.III.L",
        "stem": "What generally provides the actuating power for a thrust reverser system?",
        "options": ["Electrical power only",
                    "Bleed air from the APU only",
                    "Pneumatic or hydraulic power"],
        "correctIndex": 2,
        "explanation": "Actuating power for a thrust reverser system is generally pneumatic or hydraulic, using gearboxes, flexdrives, screwjacks, control valves, and air or hydraulic motors to deploy or stow the reverser. The systems are locked in the stowed position until commanded to deploy by the flight deck, and there is an indication in the flight deck of reverser status.",
        "citation": "FAA-H-8083-32, Ch. 3",
    },
}

def main():
    for (fname, qid), new_q in FIXES.items():
        path = ROOT / "content" / "partial" / fname
        qs = json.loads(path.read_text())
        hit = [i for i, q in enumerate(qs) if q["id"] == qid]
        assert len(hit) == 1, f"{qid} not found exactly once in {fname}: {hit}"
        qs[hit[0]] = new_q
        path.write_text(json.dumps(qs, indent=1) + "\n")
        print(f"fixed {qid} in {fname}")
    print(f"{len(FIXES)} questions replaced")

if __name__ == "__main__":
    main()
