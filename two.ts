#!/usr/bin/env node

import { Console, Effect } from "effect";

const SamplePrograms = [
    { program: "vrvbvg", expectedResult: 33 },
    { program: "groovyyoyo", expectedResult: 55 },
    { program: "roygbvroygbvroygbv", expectedResult: 103 },
];

const MainProgram = "byoobryorrbbvorbrvryvrvyvbbobbbbvborybyryyovborrbbrvvrrrrbboryroooyyrborbybbbrvvyobvybrbrrrorrybrvbrrroobbbobrbyovyvvrvybybbyyrrrbbvybbbrrrvobovbbrbvyryyybyobyrvybbrvbrbbbryorybrobrvboyyyoovbboryvbvrbbvborrboovobrorrrvyoryyvbvrbyyvryrorvbbbrvbrbyoorrvoobvryyvryyyyvooryrbbbbbobbyyvvrrryyobbbbbryyrbybrrrorrobyrvyyyoovybobbbbbroobyoyrrobryboyrbroyyvyyorobbyrrobrrbrrrorvovryvoorvvvyrbbbybbvrvvbbrbyroybyvvrrbbvrvbbvrrvorrryrbbrvboybrybobbyorbvbrbrrbbyorryyyrobobryoyvbboobbvboorvryooybvvobbrrybryyroyrrbryoroybrrybrvooybobbyrrrobrbvroryrroyrooobovrybbrobyrobrroryyrryoybrrryovvryrrbovbbovbbybyrvvorovboroyryvbvvvyobbrbbvyoovbvvvborybrbyyroobyvoovvoyyyvrovrororvovbbyrbybbbbyobborvvbyooryrvbrvroovrrbvvyyvyovryvyvbybvrrrbyrobrvvoboryybrrbrborvvvyyyrorbyrrrobyvbrrbbyroobrybrybyobyovyrobyrrbybrbrbvvbrbrbyrrvrbyvvvvrobbbybyrobryobovryyrybbvoryyrooybrvoyrrvoybybrvbbbrbrbrrrbrrbbrbybbrvvvybyvroyyrryybrrrryorbobbrrrvbrbbbbboyrrvobyyyobvvoovyobrooyrvbyvor"

const waypoints = ["r", "o", "y", "g", "b", "v"];
type Waypoint = (typeof waypoints)[number];

const calculateDistance = (from: Waypoint, to: Waypoint): number => {
    const fromIndex = waypoints.indexOf(from);
    const toIndex = waypoints.indexOf(to);
    if (fromIndex > toIndex) {
        return waypoints.length - fromIndex + toIndex;
    } else if (fromIndex < toIndex) {
        return toIndex - fromIndex;
    }
    // equal
    return waypoints.length;
};

const distanceOrdering = (): Map<Waypoint, Waypoint[]> => {
    const mkMap = (acc: Map<Waypoint, Waypoint[]>, from: Waypoint[], to: Waypoint[]) => {
        if (from.length === 0) {
            return acc;
        }
        if (to.length === 0) {
            // done w/ list elements, remove null and reverse the order so max is first
            const rawSorted = acc.get(from[0]) ?? [];
            const cleaned = rawSorted.filter(Boolean).reverse();
            acc.set(from[0], cleaned);
            return mkMap(acc, from.slice(1), waypoints);
        }
        const dist = calculateDistance(from[0], to[0]);
        const rawSorted = acc.get(from[0]) ?? [];
        rawSorted[dist] = to[0];
        acc.set(from[0], rawSorted);
        return mkMap(acc, from, to.slice(1));
    };
    return mkMap(new Map(), waypoints, waypoints);
};

const waypointCountMap = (program: string): Map<Waypoint, number> => {
    const mkCount = (acc: Map<Waypoint, number>, program: string): Map<Waypoint, number> => {
        if (program.length === 0) {
            return acc;
        }
        const currWaypoint = program[0];
        acc.set(currWaypoint, (acc.get(currWaypoint) ?? 0) + 1);
        return mkCount(acc, program.slice(1));
    };
    return mkCount(new Map(), program);
};

const reArrangeForMaxProgram = (program: string): string => {
    const orderingMap = distanceOrdering();
    const countMap = waypointCountMap(program);

    const findNextMax = (currWaypoint: Waypoint, remainingWaypoints: Map<Waypoint, number>): Waypoint | null => {
        const currOrdering = orderingMap.get(currWaypoint) ?? [];
        return currOrdering.find(wp => (remainingWaypoints.get(wp) ?? 0) > 0) ?? null;
    }

    const distanceMapEmpty = (remainingWaypoints: Map<Waypoint, number>): boolean => {
        return Array.from(remainingWaypoints.values()).reduce((total, count) => total + count, 0) === 0;
    };

    const mkProgram = (acc: string, remainingWaypoints: Map<Waypoint, number>): string => {
        if (acc.length === 0 || distanceMapEmpty(remainingWaypoints)) {
            return acc;
        }
        const currWaypoint = acc[acc.length - 1];
        const nextWaypoint = findNextMax(currWaypoint, remainingWaypoints);
        if (!nextWaypoint) {
            return acc;
        }
        remainingWaypoints.set(nextWaypoint, (remainingWaypoints.get(nextWaypoint) ?? 0) - 1);
        return mkProgram(acc + nextWaypoint, remainingWaypoints);
    };

    return mkProgram("r", countMap);
};

const totalDistanceForProgram = (program: string): number => {
    const distance = (p: string, acc: number): number => {
        if (p.length < 2) {
            return acc;
        }
        return distance(p.slice(1), acc + calculateDistance(p[0], p[1]));
    };
    return distance(program, 0);
};

const main = Effect.gen(function* () {
    for (const { program, expectedResult } of SamplePrograms) {
        const newProgram = reArrangeForMaxProgram(program);
        const totalDistance = totalDistanceForProgram(newProgram);
        yield* Console.log(
            `Program: ${program}, Calculated: ${totalDistance}, Expected: ${expectedResult}`,
        );
    }
    const justRearrangedMainProgram = reArrangeForMaxProgram(MainProgram);
    const mainProgramDistance = totalDistanceForProgram(justRearrangedMainProgram);
    yield* Console.log(
        `Main Program: Calculated: ${mainProgramDistance}`
    );
});

await Effect.runPromise(main);
