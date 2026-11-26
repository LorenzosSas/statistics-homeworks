import { rademacher, convergenceInProbability, almostSureTrajectories, meanSquareConvergence, convergenceInDistribution, varianceScaling } from "../simulation.js";

function testsRademacher() {
    console.log("Tests for rademacher()");

    for (let i = 0; i < 100; i++) {
        const x = rademacher();
        console.assert(x === 1 || x === -1, `Error: rademacher should return 1 or -1, got ${x}`);
    }

    const samples = Array.from({ length: 10000 }, () => rademacher());
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    console.assert(Math.abs(mean) < 0.05, `Error: mean of rademacher should be ~0, got ${mean}`);

    const variance = samples.reduce((acc, x) => acc + x * x, 0) / samples.length;
    console.assert(Math.abs(variance - 1) < 0.05, `Error: variance of rademacher should be ~1, got ${variance}`);

    console.log("\nrademacher() tests passed.\n");
}

function testsConvergenceInProbability() {
    console.log("Tests for convergenceInProbability()");

    const nValues = [10, 100, 1000];
    const epsilon = 0.1;
    const results = convergenceInProbability(nValues, epsilon, 500);

    console.assert(results.length === nValues.length, `Error: should have ${nValues.length} results`);

    results.forEach(r => {
        console.assert(typeof r.n === 'number', "Error: n should be a number");
        console.assert(typeof r.probability === 'number', "Error: probability should be a number");
        console.assert(typeof r.theoretical === 'number', "Error: theoretical should be a number");
        console.assert(r.probability >= 0 && r.probability <= 1, `Error: probability should be in [0,1], got ${r.probability}`);
    });

    console.assert(results[0].probability > results[results.length - 1].probability, "Error: probability should decrease as n increases");

    console.assert(results[results.length - 1].probability < 0.2, `Error: probability should be small for large n, got ${results[results.length - 1].probability}`);

    console.log("\nconvergenceInProbability() tests passed.\n");
}

function testsAlmostSureTrajectories() {
    console.log("Tests for almostSureTrajectories()");

    const n = 100;
    const m = 10;
    const trajectories = almostSureTrajectories(n, m);

    console.assert(trajectories.length === m, `Error: should have ${m} trajectories`);

    trajectories.forEach((traj, i) => {
        console.assert(traj.length === n, `Error: trajectory ${i} should have ${n} steps`);

        traj.forEach(({ i: step, value }) => {
            console.assert(typeof step === 'number', "Error: step should be a number");
            console.assert(typeof value === 'number', "Error: value should be a number");
            console.assert(step >= 1 && step <= n, `Error: step should be in [1, ${n}], got ${step}`);
        });

        console.assert(Math.abs(Math.abs(traj[0].value) - 1) < 1e-10, "Error: first step should be ±1");
    });

    const finalValues = trajectories.map(t => Math.abs(t[n-1].value));
    const avgFinal = finalValues.reduce((a, b) => a + b, 0) / m;
    console.assert(avgFinal < 0.5, `Error: trajectories should converge toward 0 for large n, got avg=${avgFinal}`);

    console.log("\nalmostSureTrajectories() tests passed.\n");
}

function testsMeanSquareConvergence() {
    console.log("Tests for meanSquareConvergence()");

    const nValues = [10, 100, 1000];
    const results = meanSquareConvergence(nValues, 1000);

    console.assert(results.length === nValues.length, `Error: should have ${nValues.length} results`);

    results.forEach(r => {
        console.assert(typeof r.empirical === 'number', "Error: empirical should be a number");
        console.assert(typeof r.theoretical === 'number', "Error: theoretical should be a number");
        console.assert(r.empirical >= 0, "Error: empirical should be >= 0");

        console.assert(Math.abs(r.theoretical - 1/r.n) < 1e-10, `Error: theoretical should be 1/n=${1/r.n}, got ${r.theoretical}`);

        console.assert(Math.abs(r.empirical - r.theoretical) < r.theoretical, `Error: empirical ${r.empirical} should be close to theoretical ${r.theoretical}`);
    });

    const empiricals = results.map(r => r.empirical);
    console.assert(empiricals[0] > empiricals[empiricals.length - 1], "Error: mean square error should decrease as n increases");

    console.log("\nmeanSquareConvergence() tests passed.\n");
}

function testsConvergenceInDistribution() {
    console.log("Tests for convergenceInDistribution()");

    const n = 1000;
    const m = 500;
    const values = convergenceInDistribution(n, m);

    console.assert(values.length === m, `Error: should have ${m} values`);

    values.forEach((v, i) => {
        console.assert(isFinite(v), `Error: value ${i} should be finite, got ${v}`);
    });

    const mean = values.reduce((a, b) => a + b, 0) / m;
    console.assert(Math.abs(mean) < 0.15, `Error: mean should be ~0, got ${mean}`);

    const variance = values.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0) / m;
    console.assert(Math.abs(variance - 1) < 0.2, `Error: variance should be ~1, got ${variance}`);

    const smallValues = convergenceInDistribution(5, m);
    console.assert(smallValues.length === m, `Error: small n should still return ${m} values`);

    console.log("\nconvergenceInDistribution() tests passed.\n");
}

function testsVarianceScaling() {
    console.log("Tests for varianceScaling()");

    const nValues = [10, 100, 1000];
    const results = varianceScaling(nValues, 1000);

    console.assert(results.length === nValues.length, `Error: should have ${nValues.length} results`);

    results.forEach(r => {
        console.assert(typeof r.varSn === 'number', "Error: varSn should be a number");
        console.assert(typeof r.varSnOverN === 'number', "Error: varSnOverN should be a number");
        console.assert(typeof r.varSnOverSqrtN === 'number', "Error: varSnOverSqrtN should be a number");

        console.assert(Math.abs(r.theoreticalVarSn - r.n) < 1e-10, `Error: theoreticalVarSn should be n=${r.n}`);
        console.assert(Math.abs(r.theoreticalVarSnOverN - 1/r.n) < 1e-10, `Error: theoreticalVarSnOverN should be 1/n`);
        console.assert(Math.abs(r.theoreticalVarSnOverSqrtN - 1) < 1e-10, `Error: theoreticalVarSnOverSqrtN should be 1`);

        console.assert(Math.abs(r.varSn - r.theoreticalVarSn) < r.theoreticalVarSn * 0.3, `Error: empirical varSn should be close to ${r.theoreticalVarSn}, got ${r.varSn}`);
        console.assert(Math.abs(r.varSnOverSqrtN - r.theoreticalVarSnOverSqrtN) < 0.3, `Error: empirical varSnOverSqrtN should be ~1, got ${r.varSnOverSqrtN}`);
    });

    const varsSqrtN = results.map(r => r.varSnOverSqrtN);
    const maxDiff = Math.max(...varsSqrtN) - Math.min(...varsSqrtN);
    console.assert(maxDiff < 0.5, `Error: Var(Sn/√n) should be approximately constant, maxDiff=${maxDiff}`);

    const varsN = results.map(r => r.varSnOverN);
    console.assert(varsN[0] > varsN[varsN.length - 1], "Error: Var(Sn/n) should decrease as n increases");

    console.log("\nvarianceScaling() tests passed.\n");
}

function runTests() {
    testsRademacher();
    testsConvergenceInProbability();
    testsAlmostSureTrajectories();
    testsMeanSquareConvergence();
    testsConvergenceInDistribution();
    testsVarianceScaling();
    console.log("All tests passed.");
}

runTests();