export const EXAMPLES = {

    medical: {
        name: 'Medical Test',
        category: 'classic',
        source: 'Casscells, Schoenberger & Graboys (1978), New England Journal of Medicine',
        description: 'A disease affects 1 in 1000 people. A test has 99% sensitivity and 95% specificity. What is the probability of having the disease given a positive test?',
        hypothesis: 'H: patient has the disease',
        evidence: 'E: test is positive',
        prior: 0.001,
        priorLabel: 'P(disease) = 0.1% (prevalence)',
        likelihood: 0.99,
        likelihoodLabel: 'P(positive | disease) = 99% (sensitivity)',
        likelihoodNeg: 0.05,
        likelihoodNegLabel: 'P(positive | no disease) = 5% (1 - specificity)',
        insight: 'Despite a 99% accurate test, the posterior is only ~2%. This counterintuitive result occurs because the disease is very rare, most positive tests are false positives. This is known as the base rate fallacy.'
    },

    montyHall: {
        name: 'Monty Hall Problem',
        category: 'classic',
        source: 'Selvin (1975), The American Statistician, vol. 29, no. 1',
        description: 'A car is behind one of three doors. You pick door 1. The host opens door 3 (always a goat). Should you switch to door 2?',
        hypothesis: 'H: car is behind door 2',
        evidence: 'E: host opens door 3',
        prior: 1/3,
        priorLabel: 'P(car behind door 2) = 1/3',
        likelihood: 1,
        likelihoodLabel: 'P(host opens door 3 | car behind door 2) = 1',
        likelihoodNeg: 0.5,
        likelihoodNegLabel: 'P(host opens door 3 | car behind door 1) = 1/2',
        insight: 'Switching doubles your probability of winning from 1/3 to 2/3. The host\'s action provides information that updates our belief about where the car is.'
    },

    spam: {
        name: 'Spam Filter (Naive Bayes)',
        category: 'classic',
        source: 'Graham, P. (2002). A Plan for Spam. paulgraham.com',
        description: 'An email contains the word "free". 30% of emails are spam. The word "free" appears in 80% of spam and 10% of legitimate emails.',
        hypothesis: 'H: email is spam',
        evidence: 'E: email contains "free"',
        prior: 0.30,
        priorLabel: 'P(spam) = 30%',
        likelihood: 0.80,
        likelihoodLabel: 'P("free" | spam) = 80%',
        likelihoodNeg: 0.10,
        likelihoodNegLabel: 'P("free" | legitimate) = 10%',
        insight: 'The posterior probability of spam given the word "free" is ~77%. Naive Bayes spam filters work by multiplying these probabilities across all words in the email, assuming conditional independence.'
    },

    ids: {
        name: 'Intrusion Detection System',
        category: 'cybersecurity',
        source: 'Axelsson, S. (2000). The base-rate fallacy and its implications for the difficulty of intrusion detection. IEEE Symposium on Security and Privacy.',
        description: 'An IDS has 99% detection rate and 0.1% false positive rate. Network attacks occur with probability 0.01%. What is P(actual attack | alert)?',
        hypothesis: 'H: network is under attack',
        evidence: 'E: IDS fires an alert',
        prior: 0.0001,
        priorLabel: 'P(attack) = 0.01% (base rate)',
        likelihood: 0.99,
        likelihoodLabel: 'P(alert | attack) = 99% (detection rate)',
        likelihoodNeg: 0.001,
        likelihoodNegLabel: 'P(alert | no attack) = 0.1% (false positive rate)',
        insight: 'Even with an excellent IDS, P(attack | alert) ≈ 9%. For every real attack, there are ~10 false alarms. This is Axelsson\'s base-rate fallacy applied to intrusion detection, a fundamental challenge in security operations.'
    },

    vulnerability: {
        name: 'Vulnerability Assessment',
        category: 'cybersecurity',
        source: 'Based on common penetration testing methodology',
        description: 'A vulnerability scanner reports a critical CVE on a system. Scanners have 95% true positive rate and 8% false positive rate. Prior probability that the system is vulnerable: 20%.',
        hypothesis: 'H: system is actually vulnerable',
        evidence: 'E: scanner reports vulnerability',
        prior: 0.20,
        priorLabel: 'P(vulnerable) = 20%',
        likelihood: 0.95,
        likelihoodLabel: 'P(report | vulnerable) = 95%',
        likelihoodNeg: 0.08,
        likelihoodNegLabel: 'P(report | not vulnerable) = 8%',
        insight: 'P(vulnerable | report) ≈ 75%. Even with a good scanner, 1 in 4 reported vulnerabilities may be false positives. This justifies manual verification before patching, especially for critical systems.'
    },

    malware: {
        name: 'Malware Classification',
        category: 'cybersecurity',
        source: 'Based on antivirus industry statistics',
        description: 'An antivirus flags a file as malware. The classifier has 99.5% sensitivity and 0.5% false positive rate. 0.1% of files in the wild are malware.',
        hypothesis: 'H: file is malware',
        evidence: 'E: antivirus flags the file',
        prior: 0.001,
        priorLabel: 'P(malware) = 0.1%',
        likelihood: 0.995,
        likelihoodLabel: 'P(flag | malware) = 99.5%',
        likelihoodNeg: 0.005,
        likelihoodNegLabel: 'P(flag | benign) = 0.5%',
        insight: 'P(malware | flag) ≈ 17%. Even a highly accurate antivirus produces mostly false positives when malware prevalence is low. This explains why antivirus products use multiple detection layers and behavioral analysis beyond static signatures.'
    }
};