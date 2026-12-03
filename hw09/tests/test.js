import { DATASETS, parseCSV } from "../datasets.js";
import { mean, variance, stdDev, covariance, pearsonR, regressionYonX, regressionXonY, verifyGeometricMean, rSquared, residuals, fullRegressionStats } from "../regression.js";
import { generateIndependent, generateDependent, generateDependentUncorrelated, distributionOfR, convergenceOfR } from "../simulation.js";

function testsDATASETS() {
    console.log("Tests for DATASETS");

    for (const [key, ds] of Object.entries(DATASETS)) {
        console.assert(typeof ds.name === 'string', `Error: ${key} should have a name`);
        console.assert(Array.isArray(ds.data) && ds.data.length > 0, `Error: ${key} should have data`);
        console.assert(typeof ds.variables.X === 'string', `Error: ${key} should have X`);
        console.assert(typeof ds.variables.Y === 'string', `Error: ${key} should have Y`);

        ds.data.forEach((row, i) => {
            console.assert(isFinite(row.X), `Error: ${key} row ${i} X should be finite`);
            console.assert(isFinite(row.Y), `Error: ${key} row ${i} Y should be finite`);
        });
    }

    console.log("\nDATASETS tests passed.\n");
}

function testsParseCSV() {
    console.log("Tests for parseCSV()");

    const csv = `Height,Weight\n160,55\n170,65\n180,75`;
    const result = parseCSV(csv);
    console.assert(result.data.length === 3, `Error: should have 3 rows`);
    console.assert(result.variables.X === 'Height', "Error: X should be 'Height'");
    console.assert(result.variables.Y === 'Weight', "Error: Y should be 'Weight'");
    console.assert(result.data[0].X === 160, "Error: first X should be 160");
    console.assert(result.data[0].Y === 55, "Error: first Y should be 55");

    const csv2 = `1,2\n3,4\n5,6`;
    const result2 = parseCSV(csv2, 0, 1, false);
    console.assert(result2.data.length === 3, "Error: should have 3 rows without header");
    console.assert(result2.variables.X === 'X', "Error: X should be 'X' without header");

    const csv3 = `ID,X,Y\n1,10,20\n2,30,40`;
    const result3 = parseCSV(csv3, 1, 2);
    console.assert(result3.variables.X === 'X', "Error: X col should be 'X'");
    console.assert(result3.data[0].X === 10, "Error: first X should be 10");

    const csv4 = `X,Y\n1,2\nabc,def\n3,4`;
    const result4 = parseCSV(csv4);
    console.assert(result4.data.length === 2, "Error: non-numeric rows should be filtered");

    console.log("\nparseCSV() tests passed.\n");
}

function testsMean() {
    console.log("Tests for mean()");

    console.assert(mean([1, 2, 3, 4, 5]) === 3, "Error: mean([1,2,3,4,5]) should be 3");
    console.assert(mean([0]) === 0, "Error: mean([0]) should be 0");
    console.assert(mean([-1, 1]) === 0, "Error: mean([-1,1]) should be 0");
    console.assert(Math.abs(mean([1, 2, 3]) - 2) < 1e-10, "Error: mean([1,2,3]) should be 2");

    console.log("\nmean() tests passed.\n");
}

function testsVariance() {
    console.log("Tests for variance()");

    console.assert(variance([5, 5, 5]) === 0, "Error: variance of constant should be 0");
    console.assert(variance([-1, 1]) === 1, "Error: variance([-1,1]) should be 1");
    console.assert(Math.abs(variance([0, 1]) - 0.25) < 1e-10, "Error: variance([0,1]) should be 0.25");

    console.log("\nvariance() tests passed.\n");
}

function testsStdDev() {
    console.log("Tests for stdDev()");

    console.assert(stdDev([5, 5, 5]) === 0, "Error: stdDev of constant should be 0");
    console.assert(Math.abs(stdDev([-1, 1]) - 1) < 1e-10, "Error: stdDev([-1,1]) should be 1");

    console.log("\nstdDev() tests passed.\n");
}

function testsCovariance() {
    console.log("Tests for covariance()");

    const xs = [1, 2, 3, 4, 5];
    console.assert(Math.abs(covariance(xs, xs) - variance(xs)) < 1e-10, "Error: Cov(X,X) should equal Var(X)");

    const ys = [3, 1, 4, 1, 5];
    console.assert(Math.abs(covariance(xs, ys) - covariance(ys, xs)) < 1e-10, "Error: covariance should be symmetric");

    const negXs = xs.map(x => -x);
    console.assert(Math.abs(covariance(xs, negXs) + variance(xs)) < 1e-10, "Error: Cov(X,-X) should equal -Var(X)");

    const const5 = [5, 5, 5, 5, 5];
    console.assert(covariance(xs, const5) === 0, "Error: covariance with constant should be 0");

    console.log("\ncovariance() tests passed.\n");
}

function testsPearsonR() {
    console.log("Tests for pearsonR()");

    const xs = [1, 2, 3, 4, 5];
    const ys = [2, 4, 6, 8, 10];
    const r1 = pearsonR(xs, ys);
    console.assert(r1 >= -1 && r1 <= 1, `Error: r should be in [-1,1], got ${r1}`);

    console.assert(Math.abs(r1 - 1) < 1e-10, `Error: perfect positive correlation should give r=1, got ${r1}`);

    const negYs = ys.map(y => -y);
    const r2 = pearsonR(xs, negYs);
    console.assert(Math.abs(r2 + 1) < 1e-10, `Error: perfect negative correlation should give r=-1, got ${r2}`);

    const const5 = [5, 5, 5, 5, 5];
    console.assert(pearsonR(xs, const5) === 0, "Error: constant variable should give r=0");

    const zs = [3, 1, 4, 1, 5];
    console.assert(Math.abs(pearsonR(xs, zs) - pearsonR(zs, xs)) < 1e-10, "Error: pearsonR should be symmetric");

    console.log("\npearsonR() tests passed.\n");
}

function testsRegressionYonX() {
    console.log("Tests for regressionYonX()");

    const xs = [1, 2, 3, 4, 5];
    const ys = xs.map(x => 2 * x + 1);
    const reg = regressionYonX(xs, ys);
    console.assert(Math.abs(reg.b - 2) < 1e-10, `Error: slope should be 2, got ${reg.b}`);
    console.assert(Math.abs(reg.a - 1) < 1e-10, `Error: intercept should be 1, got ${reg.a}`);

    console.assert(Math.abs(reg.predict(3) - 7) < 1e-10, `Error: predict(3) should be 7, got ${reg.predict(3)}`);

    const mx = mean(xs);
    const my = mean(ys);
    console.assert(Math.abs(reg.predict(mx) - my) < 1e-10, "Error: regression line should pass through (meanX, meanY)");

    let threw = false;
    try { regressionYonX([5, 5, 5], [1, 2, 3]); } catch(e) { threw = true; }
    console.assert(threw, "Error: zero variance X should throw");

    console.log("\nregressionYonX() tests passed.\n");
}

function testsRegressionXonY() {
    console.log("Tests for regressionXonY()");

    const xs = [1, 2, 3, 4, 5];
    const ys = xs.map(x => 2 * x + 1);
    const reg = regressionXonY(xs, ys);
    console.assert(Math.abs(reg.d - 0.5) < 1e-10, `Error: d should be 0.5, got ${reg.d}`);
    console.assert(Math.abs(reg.c + 0.5) < 1e-10,  `Error: c should be -0.5, got ${reg.c}`);
    console.assert(Math.abs(reg.predictX(7) - 3) < 1e-10, `Error: predictX(7) should be 3, got ${reg.predictX(7)}`);

    let threw = false;
    try { regressionXonY([1, 2, 3], [5, 5, 5]); } catch(e) { threw = true; }
    console.assert(threw, "Error: zero variance Y should throw");

    console.log("\nregressionXonY() tests passed.\n");
}

function testsVerifyGeometricMean() {
    console.log("Tests for verifyGeometricMean()");

    const xs = [1, 2, 3, 4, 5];
    const ys = xs.map(x => 2 * x + 1);
    const result = verifyGeometricMean(xs, ys);

    console.assert(Math.abs(result.r - 1) < 1e-10,  `Error: r should be 1 for perfect correlation, got ${result.r}`);
    console.assert(Math.abs(result.geometricMean - 1) < 1e-10, `Error: geometric mean should be 1, got ${result.geometricMean}`);
    console.assert(result.verified === true, "Error: should be verified for perfect correlation");
    console.assert(result.error < 1e-10, `Error: error should be ~0, got ${result.error}`);

    const negYs = xs.map(x => -2 * x + 10);
    const resultNeg = verifyGeometricMean(xs, negYs);
    console.assert(resultNeg.r < 0, "Error: r should be negative for negative correlation");
    console.assert(resultNeg.geometricMean < 0, "Error: geometric mean should be negative for negative correlation");
    console.assert(resultNeg.verified === true, "Error: should be verified for negative correlation");

    const xs2 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const ys2 = [2, 3, 5, 4, 6, 7, 8, 7, 9, 10];
    const result2 = verifyGeometricMean(xs2, ys2);
    console.assert(result2.error < 1e-10,  `Error: geometric mean should equal r for real data, error=${result2.error}`);

    console.log("\nverifyGeometricMean() tests passed.\n");
}

function testsRSquared() {
    console.log("Tests for rSquared()");

    const xs = [1, 2, 3, 4, 5];
    const ys = xs.map(x => 2 * x + 1);
    console.assert(Math.abs(rSquared(xs, ys) - 1) < 1e-10, `Error: R² for perfect correlation should be 1, got ${rSquared(xs, ys)}`);

    const zs = [3, 1, 4, 1, 5];
    const r2 = rSquared(xs, zs);
    console.assert(r2 >= 0 && r2 <= 1,  `Error: R² should be in [0,1], got ${r2}`);

    const r = pearsonR(xs, zs);
    console.assert(Math.abs(r2 - r * r) < 1e-10, "Error: R² should equal r²");

    console.log("\nrSquared() tests passed.\n");
}

function testsResiduals() {
    console.log("Tests for residuals()");

    const xs = [1, 2, 3, 4, 5];
    const ys = xs.map(x => 2 * x + 1);
    const res = residuals(xs, ys);
    res.forEach((r, i) => {
        console.assert(Math.abs(r) < 1e-10, `Error: residual ${i} should be 0 for perfect fit, got ${r}`);
    });

    const xs2 = [1, 2, 3, 4, 5];
    const ys2 = [2, 3, 5, 4, 6];
    const res2 = residuals(xs2, ys2);
    const sumRes = res2.reduce((a, b) => a + b, 0);
    console.assert(Math.abs(sumRes) < 1e-10,  `Error: sum of residuals should be ~0, got ${sumRes}`);
    console.assert(res2.length === xs2.length, `Error: should have ${xs2.length} residuals`);

    console.log("\nresiduals() tests passed.\n");
}

function testsFullRegressionStats() {
    console.log("Tests for fullRegressionStats()");

    const xs = [1, 2, 3, 4, 5];
    const ys = [2, 4, 5, 4, 5];
    const stats = fullRegressionStats(xs, ys);

    console.assert(stats.n === 5, `Error: n should be 5, got ${stats.n}`);
    console.assert(typeof stats.meanX === 'number', "Error: meanX should be a number");
    console.assert(typeof stats.r === 'number', "Error: r should be a number");
    console.assert(stats.r >= -1 && stats.r <= 1, "Error: r should be in [-1,1]");
    console.assert(stats.r2 >= 0 && stats.r2 <= 1, "Error: r2 should be in [0,1]");
    console.assert(typeof stats.covariance === 'number', "Error: covariance should be a number");
    console.assert(stats.verify.verified === true, "Error: geometric mean verification should pass");
    console.assert(stats.ssResiduals <= stats.ssTotal + 1e-10, "Error: ssResiduals should be <= ssTotal");

    console.log("\nfullRegressionStats() tests passed.\n");
}

function testsGenerateIndependent() {
    console.log("Tests for generateIndependent()");

    const { xs, ys, r } = generateIndependent(1000);

    console.assert(xs.length === 1000, `Error: should have 1000 xs`);
    console.assert(ys.length === 1000, `Error: should have 1000 ys`);
    console.assert(typeof r === 'number', "Error: r should be a number");
    console.assert(r >= -1 && r <= 1, `Error: r should be in [-1,1], got ${r}`);

    console.assert(Math.abs(r) < 0.15, `Error: r for independent variables should be ~0, got ${r}`);

    const mx = mean(xs);
    const my = mean(ys);
    console.assert(Math.abs(mx) < 0.2, `Error: mean of xs should be ~0, got ${mx}`);
    console.assert(Math.abs(my) < 0.2, `Error: mean of ys should be ~0, got ${my}`);

    console.log("\ngenerateIndependent() tests passed.\n");
}

function testsGenerateDependent() {
    console.log("Tests for generateDependent()");

    const slope = 2;
    const noise = 0.1;
    const { xs, ys, r } = generateDependent(1000, slope, noise);

    console.assert(xs.length === 1000, `Error: should have 1000 xs`);
    console.assert(ys.length === 1000, `Error: should have 1000 ys`);
    console.assert(r >= -1 && r <= 1, `Error: r should be in [-1,1]`);

    console.assert(r > 0.9, `Error: r should be high for strong linear relation, got ${r}`);

    const { r: rNeg } = generateDependent(1000, -2, 0.1);
    console.assert(rNeg < -0.9, `Error: r should be negative for negative slope, got ${rNeg}`);

    const theoreticalR = slope / Math.sqrt(slope * slope + noise * noise);
    console.assert(Math.abs(r - theoreticalR) < 0.05, `Error: r should be close to theoretical ${theoreticalR}, got ${r}`);

    console.log("\ngenerateDependent() tests passed.\n");
}

function testsGenerateDependentUncorrelated() {
    console.log("Tests for generateDependentUncorrelated()");

    const { xs, ys, r } = generateDependentUncorrelated(1000);

    console.assert(xs.length === 1000, `Error: should have 1000 xs`);
    console.assert(ys.length === 1000, `Error: should have 1000 ys`);
0
    ys.forEach((y, i) => {
        console.assert(y >= 0, `Error: Y=${y} should be >= 0 since Y=X²`);
    });

    console.assert(Math.abs(r) < 0.15, `Error: r for Y=X² should be ~0 for symmetric X, got ${r}`);

    xs.forEach((x, i) => {
        console.assert(Math.abs(ys[i] - x * x) < 1e-10, `Error: Y should equal X², got ${ys[i]} instead of ${x * x}`);
    });

    console.log("\ngenerateDependentUncorrelated() tests passed.\n");
}

function testsDistributionOfR() {
    console.log("Tests for distributionOfR()");

    const rs = distributionOfR(100, 200);

    console.assert(rs.length === 200, `Error: should have 200 r values`);

    rs.forEach((r, i) => {
        console.assert(r >= -1 && r <= 1, `Error: r[${i}] should be in [-1,1], got ${r}`);
    });

    const meanR = rs.reduce((a, b) => a + b, 0) / rs.length;
    console.assert(Math.abs(meanR) < 0.1, `Error: mean of r values should be ~0, got ${meanR}`);

    const rsSmall = distributionOfR(10, 200);
    const rsLarge = distributionOfR(1000, 200);
    const varSmall = rsSmall.reduce((acc, r) => acc + r * r, 0) / rsSmall.length;
    const varLarge = rsLarge.reduce((acc, r) => acc + r * r, 0) / rsLarge.length;
    console.assert(varLarge < varSmall, `Error: variance of r should decrease with larger n`);

    console.log("\ndistributionOfR() tests passed.\n");
}

function testsConvergenceOfR() {
    console.log("Tests for convergenceOfR()");

    const nValues = [10, 50, 100, 500, 1000];
    const slope = 1;
    const noise = 0.5;
    const results = convergenceOfR(nValues, slope, noise);

    console.assert(results.length === nValues.length, `Error: should have ${nValues.length} results`);

    const theoreticalR = slope / Math.sqrt(slope * slope + noise * noise);

    results.forEach(r => {
        console.assert(typeof r.meanR === 'number', "Error: meanR should be a number");
        console.assert(typeof r.varR === 'number', "Error: varR should be a number");
        console.assert(Math.abs(r.theoreticalR - theoreticalR) < 1e-10, `Error: theoreticalR should be ${theoreticalR}`);
    });

    const vars = results.map(r => r.varR);
    console.assert(vars[0] > vars[vars.length - 1], "Error: variance of r should decrease as n increases");

    const lastResult = results[results.length - 1];
    console.assert(Math.abs(lastResult.meanR - theoreticalR) < 0.05, `Error: meanR should converge to ${theoreticalR}, got ${lastResult.meanR}`);

    console.log("\nconvergenceOfR() tests passed.\n");
}

function runTests() {
    testsDATASETS();
    testsParseCSV();
    testsMean();
    testsVariance();
    testsStdDev();
    testsCovariance();
    testsPearsonR();
    testsRegressionYonX();
    testsRegressionXonY();
    testsVerifyGeometricMean();
    testsRSquared();
    testsResiduals();
    testsFullRegressionStats();
    testsGenerateIndependent();
    testsGenerateDependent();
    testsGenerateDependentUncorrelated();
    testsDistributionOfR();
    testsConvergenceOfR();
    console.log("All tests passed.");
}

runTests();

