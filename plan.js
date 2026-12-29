// The schedule. Edit here, then run: python tools/build.py
// Item: [id, kind, title, lessonId?]. kind: theory | coding | sql
window.PLAN={start:'2026-12-28',minMinutes:20,weekHours:15,badWeekHours:10,weeks:[
{id:'w1',from:'2026-12-28',title:'Noise and spread',items:[
['w1t1','theory','Noise vs systematic error','01'],['w1t2','theory','Distributions, mean, variance and standard deviation','02'],['w1t3','theory','Standard error: where s/√n comes from','03'],
['w1c1','coding','Merges and row-count checks'],['w1c2','coding','Missing values, dates and copies'],['w1c3','coding','groupby, pivot tables and checking totals'],['w1s1','sql','Window functions, timed']]},
{id:'w2',from:'2027-01-04',title:'Intervals, tests and fair comparisons',items:[
['w2t1','theory','Confidence intervals'],['w2t2','theory','Basic probability and Bayes'],['w2t3','theory','P-values, power and smallest detectable effect'],['w2t4','theory','Confounding and selection bias'],
['w2c1','coding','Functions with edge cases and tests'],['w2c2','coding','NumPy basics'],['w2c3','coding','Simulate an A/B test'],['w2s1','sql','Joins and duplicates, timed']]},
{id:'w3',from:'2027-01-11',title:'Regression',items:[
['w3t1','theory','Linear regression'],['w3t2','theory','Bias vs variance'],['w3t3','theory','Regularisation: ridge and lasso'],['w3t4','theory','Data leakage'],
['w3c1','coding','Build and check a regression'],['w3c2','coding','Train and test splits without leakage'],['w3s1','sql','Cohorts and repeat customers']]},
{id:'w4',from:'2027-01-18',title:'Classification',items:[
['w4t1','theory','Logistic regression and log loss'],['w4t2','theory','Thresholds and the confusion matrix'],['w4t3','theory','Precision, recall and F1'],['w4t4','theory','ROC-AUC and PR-AUC'],
['w4c1','coding','Write the metrics from scratch'],['w4c2','coding','Build and judge a classifier alone'],['w4s1','sql','Funnels, timed']]},
{id:'w5',from:'2027-01-25',title:'Trees and boosting',items:[
['w5t1','theory','Decision trees'],['w5t2','theory','Random forest'],['w5t3','theory','Gradient boosting'],['w5t4','theory','Imbalanced data'],
['w5c1','coding','Compare a tree, a forest and boosting'],['w5c2','coding','Handle an imbalanced dataset'],['w5s1','sql','Mixed set, timed']]},
{id:'w6',from:'2027-02-01',title:'Making models trustworthy',items:[
['w6t1','theory','Cross-validation'],['w6t2','theory','Calibration'],['w6t3','theory','Tuning and feature engineering'],['w6t4','theory','Feature importance and SHAP'],
['w6c1','coding','Tune a model with cross-validation'],['w6c2','coding','Explain a model to a non-technical reader'],['w6s1','sql','Build model features in SQL']]},
{id:'w7',from:'2027-02-08',title:'Forecasting',items:[
['w7t1','theory','Seasonality, trend and simple baselines'],['w7t2','theory','Testing forecasts over time'],['w7t3','theory','Irregular demand and forecast ranges'],
['w7c1','coding','Forecast with a walk-forward test'],['w7c2','coding','Beat a seasonal baseline'],['w7s1','sql','Mixed set, timed']]},
{id:'w8',from:'2027-02-15',title:'Ranking and recommendations',items:[
['w8t1','theory','Shrinkage for small samples'],['w8t2','theory','Ranking and position bias'],['w8t3','theory','Recommendation basics'],
['w8c1','coding','Rank products with shrinkage'],['w8c2','coding','A small recommender'],['w8s1','sql','Top N per group']]},
{id:'w9',from:'2027-02-22',title:'Inventory and grouping',items:[
['w9t1','theory','Safety stock and order quantities'],['w9t2','theory','Linear programming: when to use it'],['w9t3','theory','K-means'],['w9t4','theory','PCA'],
['w9c1','coding','Allocate stock from a forecast'],['w9c2','coding','Group customers and check the groups'],['w9s1','sql','Mixed set, timed']]},
{id:'w10',from:'2027-03-01',title:'Experiments and overview',items:[
['w10t1','theory','Experiment design and sample ratio checks'],['w10t2','theory','Reading a messy experiment'],['w10t3','theory','KNN, Naive Bayes and SVM overview'],
['w10c1','coding','Full experiment readout'],['w10c2','coding','Timed mock: Python and SQL'],['w10s1','sql','Experiment metrics in SQL']]},
{id:'w11',from:'2027-03-08',title:'Revision and mocks',items:[
['w11t1','theory','Explain the nine core topics without notes'],['w11t2','theory','Redo every topic marked repeat'],
['w11c1','coding','Timed mock: data cleaning'],['w11c2','coding','Timed mock: build and judge a model'],['w11s1','sql','Timed mock: SQL']]}
]};
