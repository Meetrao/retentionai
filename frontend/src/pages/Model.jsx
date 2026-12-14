import { Stat } from '../components/ui';

// Raw feature names from the IBM HR dataset, in plain words.
const FEATURE_NAMES = {
  MonthlyIncome: 'Monthly income',
  Age: 'Age',
  TotalWorkingYears: 'Total years working',
  Income_Per_Exp_Year: 'Income per year of experience',
  DailyRate: 'Daily rate',
  YearsAtCompany: 'Years at the company',
  YearsWithCurrManager: 'Years with current manager',
  Overall_Satisfaction: 'Overall satisfaction',
  OverTime: 'Works overtime',
  DistanceFromHome: 'Distance from home',
  YearsSinceLastPromotion: 'Years since last promotion',
};
const featureName = (f) => FEATURE_NAMES[f] || f.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');

export default function Model({ data }) {
  const m = data.metrics;
  const cm = m.confusionMatrix;
  const total = cm.truePositive + cm.falsePositive + cm.trueNegative + cm.falseNegative;
  const leavers = cm.truePositive + cm.falseNegative;
  const feats = m.topFeatures || [];
  const maxImp = Math.max(...feats.map((f) => f.importance), 0.0001);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>How well the model predicts</h1>
          <p>{m.activeModel}, trained on {m.trainedRecords?.toLocaleString('en-IN')} employee records with {m.totalFeatures} features.</p>
        </div>
      </header>

      <div className="stats">
        <Stat label="Accuracy" value={m.accuracy} note="Share of test predictions that were right" />
        <Stat label="ROC-AUC" value={m.rocAuc} note="How well it ranks leavers above stayers" />
        <Stat label="Precision" value={m.precision} note="Flagged people who actually left" />
        <Stat label="Recall" value={m.recall} note="Leavers the model caught" />
      </div>

      <div className="grid grid-2">
        <section className="panel">
          <header className="panel-head">
            <div>
              <h2>What the model weighs most</h2>
              <p>Relative importance of each input across all predictions.</p>
            </div>
          </header>
          <div className="bars compact">
            {feats.map((f, i) => (
              <div key={f.feature} className="bar-row static">
                <span className="bar-name"><strong>{featureName(f.feature)}</strong></span>
                <span className="bar-track"><span className={`bar-fill ${i === 0 ? 'lead' : ''}`} style={{ width: `${(f.importance / maxImp) * 100}%` }} /></span>
                <span className="bar-value">{f.importance.toFixed(3)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <header className="panel-head">
            <div>
              <h2>Results on held-out employees</h2>
              <p>{total} employees the model never saw in training. {cm.truePositive} of {leavers} leavers were caught.</p>
            </div>
          </header>
          <div className="cm">
            <span />
            <span className="cm-col">Predicted to stay</span>
            <span className="cm-col">Predicted to leave</span>
            <span className="cm-row">Stayed</span>
            <div className="cm-cell"><strong>{cm.trueNegative}</strong><span>Correctly cleared</span></div>
            <div className="cm-cell warn"><strong>{cm.falsePositive}</strong><span>False alarms</span></div>
            <span className="cm-row">Left</span>
            <div className="cm-cell bad"><strong>{cm.falseNegative}</strong><span>Missed leavers</span></div>
            <div className="cm-cell good"><strong>{cm.truePositive}</strong><span>Caught leavers</span></div>
          </div>
        </section>
      </div>
    </div>
  );
}
