import { EXAMPLES } from "../examples.js";
import { bayesUpdate, sequentialUpdate, priorSensitivity, bayesOdds, betaPosterior, interpretBayesFactor } from "../bayes.js";

function testsEXAMPLES() {
    console.log("Tests for EXAMPLES");

    for (const [key, ex] of Object.entries(EXAMPLES)) {
        console.assert(typeof ex.name === 'string', `Error: ${key} should have a name`);
        console.assert(typeof ex.description === 'string', `Error: ${key} should have a description`);
        console.assert(typeof ex.source === 'string', `Error: ${key} should have a source`);
        console.assert(ex.category === 'classic' || ex.category === 'cybersecurity', `Error: ${key} should have valid category`);

        console.assert(ex.prior >= 0 && ex.prior <= 1, `Error: ${key} prior should be in [0,1], got ${ex.prior}`);
        console.assert(ex.likelihood >= 0 && ex.likelihood <= 1, `Error: ${key} likelihood should be in [0,1], got ${ex.likelihood}`);
        console.assert(ex.likelihoodNeg >= 0 && ex.likelihoodNeg <= 1, `Error: ${key} likelihoodNeg should be in [0,1], got ${ex.likelihoodNeg}`);
    }

    console.assert(Math.abs(EXAMPLES.medical.prior - 0.001) < 1e-10, "Error: medical prior should be 0.001");
    console.assert(Math.abs(EXAMPLES.montyHall.prior - 1/3) < 1e-10, "Error: montyHall prior should be 1/3");
    console.assert(Math.abs(EXAMPLES.ids.prior - 0.0001) < 1e-10, "Error: IDS prior should be 0.0001");

    console.log("\nEXAMPLES tests passed.\n");
}

function testsBayesUpdate() {
    console.log("Tests for bayesUpdate()");

    const r1 = bayesUpdate(0.5, 0.8, 0.2);
    console.assert(Math.abs(r1.posterior - 0.8) < 1e-10, `Error: posterior should be 0.8, got ${r1.posterior}`);
    console.assert(Math.abs(r1.posteriorNeg - 0.2) < 1e-10, `Error: posteriorNeg should be 0.2, got ${r1.posteriorNeg}`);

    const r2 = bayesUpdate(0.3, 0.9, 0.1);
    console.assert(Math.abs(r2.posterior + r2.posteriorNeg - 1) < 1e-10, "Error: posterior + posteriorNeg should be 1");

    const r3 = bayesUpdate(0, 0.9, 0.1);
    console.assert(r3.posterior === 0, "Error: prior=0 should give posterior=0");

    const r4 = bayesUpdate(1, 0.9, 0.1);
    console.assert(r4.posterior === 1, "Error: prior=1 should give posterior=1");

    const r5 = bayesUpdate(0.3, 0.5, 0.5);
    console.assert(Math.abs(r5.posterior - 0.3) < 1e-10, "Error: equal likelihoods should not change prior");

    const r6 = bayesUpdate(0.5, 0.8, 0.4);
    console.assert(Math.abs(r6.bayesFactor - 2) < 1e-10, `Error: Bayes factor should be 2, got ${r6.bayesFactor}`);

    const medical = bayesUpdate(0.001, 0.99, 0.05);
    console.assert(medical.posterior > 0 && medical.posterior < 0.1, `Error: medical posterior should be small (~2%), got ${medical.posterior}`);

    console.assert(r2.marginal > 0 && r2.marginal <= 1, `Error: marginal should be in (0,1], got ${r2.marginal}`);

    let threw = false;
    try { bayesUpdate(0, 0.9, 0); } catch(e) {threw = true;}
    console.assert(threw, "Error: marginal=0 should throw");

    console.log("\nbayesUpdate() tests passed.\n");
}

function testsSequentialUpdate() {
    console.log("Tests for sequentialUpdate()");

    const evidences = [
        {likelihood: 0.9, likelihoodNeg: 0.1, label: 'Evidence 1'},
        {likelihood: 0.8, likelihoodNeg: 0.2, label: 'Evidence 2'}
    ];

    const steps = sequentialUpdate(0.5, evidences);

    console.assert(steps.length === 3, `Error: should have 3 steps (prior + 2 updates), got ${steps.length}`);
    console.assert(steps[0].step === 0, "Error: first step should be 0");
    console.assert(steps[0].posterior === 0.5, "Error: initial posterior should be prior");

    steps.forEach(s => {
        console.assert(s.posterior >= 0 && s.posterior <= 1, `Error: posterior at step ${s.step} should be in [0,1], got ${s.posterior}`);
    });

    const r1 = bayesUpdate(0.5, 0.9, 0.1);
    const r2 = bayesUpdate(r1.posterior, 0.8, 0.2);
    console.assert(Math.abs(steps[2].posterior - r2.posterior) < 1e-10, "Error: sequential update should match manual two-step update");

    const noEvidence = sequentialUpdate(0.3, []);
    console.assert(noEvidence.length === 1, "Error: no evidence should have 1 step");
    console.assert(noEvidence[0].posterior === 0.3, "Error: no evidence should not change prior");

    console.log("\nsequentialUpdate() tests passed.\n");
}

function testsPriorSensitivity() {
    console.log("Tests for priorSensitivity()");

    const priorValues = [0.1, 0.3, 0.5, 0.7, 0.9];
    const results = priorSensitivity(priorValues, 0.9, 0.1);

    console.assert(results.length === priorValues.length, `Error: should have ${priorValues.length} results`);

    for (let i = 1; i < results.length; i++) {
        console.assert(results[i].posterior > results[i-1].posterior, "Error: posterior should increase with prior");
    }

    results.forEach(r => {
        console.assert(r.posterior >= 0 && r.posterior <= 1, `Error: posterior should be in [0,1], got ${r.posterior}`);
    });

    const bf = results[0].bayesFactor;
    results.forEach(r => {
        console.assert(Math.abs(r.bayesFactor - bf) < 1e-10, "Error: Bayes factor should be constant across priors");
    });

    console.log("\npriorSensitivity() tests passed.\n");
}

function testsBayesOdds() {
    console.log("Tests for bayesOdds()");

    const r1 = bayesOdds(0.5, 0.8, 0.4);
    console.assert(Math.abs(r1.priorOdds - 1) < 1e-10, `Error: prior=0.5 should give priorOdds=1, got ${r1.priorOdds}`);

    console.assert(Math.abs(r1.bayesFactor - 2) < 1e-10, `Error: Bayes factor should be 2, got ${r1.bayesFactor}`);

    const r2 = bayesOdds(0.3, 0.9, 0.1);
    const r2bis = bayesUpdate(0.3, 0.9, 0.1);
    console.assert(Math.abs(r2.posterior - r2bis.posterior) < 1e-10, "Error: bayesOdds and bayesUpdate should give same posterior");

    console.assert(Math.abs(r1.logBayesFactor - Math.log10(2)) < 1e-10, `Error: logBayesFactor should be log10(2), got ${r1.logBayesFactor}`);

    console.log("\nbayesOdds() tests passed.\n");
}

function testsBetaPosterior() {
    console.log("Tests for betaPosterior()");

    const r1 = betaPosterior(1, 1, 3, 5);
    console.assert(r1.alpha === 4, `Error: alpha should be 4, got ${r1.alpha}`);
    console.assert(r1.beta === 3, `Error: beta should be 3, got ${r1.beta}`);
    console.assert(Math.abs(r1.mean - 4/7) < 1e-10, `Error: mean should be 4/7, got ${r1.mean}`);

    console.assert(r1.variance > 0, "Error: variance should be > 0");
    console.assert(r1.stdDev > 0, "Error: stdDev should be > 0");

    console.assert(r1.mean > 0 && r1.mean < 1, `Error: mean should be in (0,1), got ${r1.mean}`);

    const r2 = betaPosterior(1, 1, 90, 100);
    console.assert(r2.variance < 0.01, `Error: variance should be small with many data, got ${r2.variance}`);

    const r3 = betaPosterior(1, 1, 0, 10);
    console.assert(r3.mean < 0.2, `Error: mean should be small with k=0, got ${r3.mean}`);

    console.log("\nbetaPosterior() tests passed.\n");
}

function testsInterpretBayesFactor() {
    console.log("Tests for interpretBayesFactor()");

    console.assert(typeof interpretBayesFactor(0.5) === 'string', "Error: should return a string");
    console.assert(interpretBayesFactor(0.5).includes('against'), "Error: bf < 1 should indicate evidence against H");
    console.assert(interpretBayesFactor(2).includes('Weak'), "Error: bf=2 should be weak evidence");
    console.assert(interpretBayesFactor(5).includes('Moderate'), "Error: bf=5 should be moderate evidence");
    console.assert(interpretBayesFactor(20).includes('Strong'), "Error: bf=20 should be strong evidence");
    console.assert(interpretBayesFactor(50).includes('Very strong'), "Error: bf=50 should be very strong evidence");
    console.assert(interpretBayesFactor(200).includes('Decisive'), "Error: bf=200 should be decisive evidence");

    console.log("\ninterpretBayesFactor() tests passed.\n");
}

function runTests() {
    testsEXAMPLES();
    testsBayesUpdate();
    testsSequentialUpdate();
    testsPriorSensitivity();
    testsBayesOdds();
    testsBetaPosterior();
    testsInterpretBayesFactor();
    console.log("All tests passed.");
}

runTests();