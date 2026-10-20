import { useState } from 'react';
import { Checkbox } from '../../components/Checkbox';
import { LabeledCheckbox } from '../../components/LabeledCheckbox';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { ExamplePageHeader } from '../ExamplePageHeader';

export function CheckboxPage() {
  const [checked, setChecked] = useState(false);
  // Ask before changing: the click only opens a confirm box; the value flips
  // on Confirm. The tick must keep showing the real value meanwhile.
  const [reviewed, setReviewed] = useState(true);
  const [asking, setAsking] = useState<boolean | null>(null);

  return (
    <div className="page-content">
      <ExamplePageHeader title="Checkbox" />
      <div className="grid gap-4">
        <h1 className="heading-1">Checkbox</h1>

        {/* Basic */}
        <section>
          <h3 className="heading-3 mb-3">Basic</h3>
          <div className="flex gap-4 items-center card">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox /> Unchecked
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox defaultChecked /> Checked
            </label>
          </div>
        </section>

        {/* Controlled */}
        <section>
          <h3 className="heading-3 mb-3">Controlled</h3>
          <div className="flex gap-4 items-center card">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={checked} onChange={(e) => setChecked(e.target.checked)} />
              {checked ? 'Checked' : 'Unchecked'}
            </label>
          </div>
        </section>

        {/* Ask before changing — controlled, and onChange does NOT set the value:
            it opens a confirm box. The tick follows `checked` only, so it stays
            put while the box is open and after Cancel. */}
        <section>
          <h3 className="heading-3 mb-3">Ask before changing</h3>
          <div className="card flex flex-col gap-2">
            <LabeledCheckbox
              label={reviewed ? 'Reviewed' : 'Not reviewed'}
              checked={reviewed}
              onChange={() => setAsking(!reviewed)}
            />
            <div className="text-small text-subtle">Value: {String(reviewed)}</div>
          </div>
          <Modal open={asking !== null} onClose={() => setAsking(null)} maxWidth="24rem" width="100%">
            <div className="modal-header"><h2 className="modal-title">{asking ? 'Mark as reviewed?' : 'Remove the review mark?'}</h2></div>
            <div className="modal-content"><p>The checkbox keeps its current tick until you confirm.</p></div>
            <div className="modal-footer">
              <Button variant="ghost" size="sm" onClick={() => setAsking(null)}>Cancel</Button>
              <Button color="primary" size="sm" onClick={() => { setReviewed(!!asking); setAsking(null); }}>Confirm</Button>
            </div>
          </Modal>
        </section>

        {/* Disabled */}
        <section>
          <h3 className="heading-3 mb-3">Disabled</h3>
          <div className="flex gap-4 items-center card">
            <label className="flex items-center gap-2 text-sm cursor-not-allowed">
              <Checkbox disabled /> Disabled unchecked
            </label>
            <label className="flex items-center gap-2 text-sm cursor-not-allowed">
              <Checkbox disabled defaultChecked /> Disabled checked
            </label>
          </div>
        </section>

        {/* LabeledCheckbox */}
        <section>
          <h3 className="heading-3 mb-3">LabeledCheckbox</h3>
          <div className="card flex flex-col gap-2">
            <LabeledCheckbox label="Email notifications" defaultChecked />
            <LabeledCheckbox label="SMS notifications" />
            <LabeledCheckbox label="Push notifications" defaultChecked />
            <LabeledCheckbox label="Disabled option" disabled />
          </div>
        </section>

        {/* Multi-line labels — the box stays on the first line and the text
            wraps inside the row instead of pushing it wider. */}
        <section>
          <h3 className="heading-3 mb-3">Multi-line label</h3>
          <div className="card flex flex-col gap-3" style={{ maxWidth: '32rem' }}>
            <LabeledCheckbox
              defaultChecked
              label="Send me a summary of everything that happened while I was away, batched into one message each morning rather than a notification per event."
            />
            <LabeledCheckbox
              label={
                <>
                  <span className="font-medium">Marketing emails</span>
                  <span className="block text-subtle text-small">
                    Occasional product news and offers. We keep these rare, and you can turn them
                    off again at any time from this screen.
                  </span>
                </>
              }
            />
            <LabeledCheckbox
              disabled
              label="Disabled, and long enough to wrap onto a second line so the alignment can be checked in that state too."
            />
          </div>
        </section>

      </div>
    </div>
  );
}
