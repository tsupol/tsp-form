import { useState, type ReactNode } from 'react';
import '../../styles/alert.css';
import { useSnackbarContext } from '../../context/SnackbarContext';
import { Button } from '../../components/Button';
import { Alert } from '../../components/Alert';
import { Info, CheckCircle, AlertTriangle, XCircle, PauseCircle, Pencil, Bell } from 'lucide-react';
import { ExamplePageHeader } from '../ExamplePageHeader';

/** The same alert at a narrow (panel) and a wide width. */
function Widths({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="grid gap-3" data-demo={id}>
      <div>
        <div className="text-xs text-subtle mb-1">Narrow · 360px</div>
        <div data-width="narrow" style={{ width: 360, maxWidth: '100%' }}>{children}</div>
      </div>
      <div>
        <div className="text-xs text-subtle mb-1">Wide · 640px</div>
        <div data-width="wide" style={{ width: 640, maxWidth: '100%' }}>{children}</div>
      </div>
    </div>
  );
}

const PAUSE_TITLE = 'พักการชำระของสัญญานี้ไหม?';
const PAUSE_HINT = 'เครื่องอยู่ที่ร้านซ่อม ถ้าพักสัญญาไว้ ลูกค้าจะไม่ถูกคิดค่าปรับระหว่างรอซ่อม';

export function AlertPage() {
  const { addSnackbar } = useSnackbarContext();
  const [dismissed, setDismissed] = useState(false);

  return (
    <div className="page-content">
      <ExamplePageHeader title="Alert" />
      <div className="grid gap-4">
        <h1 className="heading-1">Alert</h1>
        <p className="text-subtle">Alert classes for inline messages and snackbar content, and an <code>Alert</code> component that writes them (needed for action buttons and a dismiss ×).</p>

        {/* All variants */}
        <section>
          <h3 className="heading-3 mb-3">Variants</h3>
          <div className="grid gap-3">
            <div className="alert alert-info">
              <Info />
              <div>
                <div className="alert-title">Information</div>
                <div className="alert-description">This is an informational message with details.</div>
              </div>
            </div>
            <div className="alert alert-success">
              <CheckCircle />
              <div>
                <div className="alert-title">Success</div>
                <div className="alert-description">Your changes have been saved successfully.</div>
              </div>
            </div>
            <div className="alert alert-warning">
              <AlertTriangle />
              <div>
                <div className="alert-title">Warning</div>
                <div className="alert-description">Please review the following items before continuing.</div>
              </div>
            </div>
            <div className="alert alert-danger">
              <XCircle />
              <div>
                <div className="alert-title">Error</div>
                <div className="alert-description">Something went wrong. Please try again later.</div>
              </div>
            </div>
          </div>
        </section>

        {/* Title only */}
        <section>
          <h3 className="heading-3 mb-3">Title Only</h3>
          <div className="grid gap-3">
            <div className="alert alert-info">
              <Info />
              <div>
                <div className="alert-title">A quick heads-up about your account.</div>
              </div>
            </div>
            <div className="alert alert-success">
              <CheckCircle />
              <div>
                <div className="alert-title">All tasks completed.</div>
              </div>
            </div>
          </div>
        </section>

        {/* Description only */}
        <section>
          <h3 className="heading-3 mb-3">Description Only</h3>
          <div className="grid gap-3">
            <div className="alert alert-warning">
              <AlertTriangle />
              <div>
                <div className="alert-description">Your session will expire in 5 minutes.</div>
              </div>
            </div>
            <div className="alert alert-danger">
              <XCircle />
              <div>
                <div className="alert-description">Unable to connect to the server. Check your network.</div>
              </div>
            </div>
          </div>
        </section>

        {/* Without icon */}
        <section>
          <h3 className="heading-3 mb-3">Without Icon</h3>
          <div className="grid gap-3">
            <div className="alert alert-info">
              <div>
                <div className="alert-title">No icon</div>
                <div className="alert-description">Alerts work without an icon too.</div>
              </div>
            </div>
          </div>
        </section>

        {/* Action buttons */}
        <section>
          <h3 className="heading-3 mb-3">Action Buttons</h3>
          <p className="text-subtle mb-3">
            <code>&lt;Alert actions=…&gt;</code> decides by its own width, not the screen's: when the text-and-buttons
            block is under 22rem the buttons go under the text, starting where the title starts; from 22rem they sit
            beside it. Put the primary button first.
          </p>

          <div className="grid gap-6">
            <div>
              <div className="font-medium mb-2">One button · centred on the text (default)</div>
              <Widths id="one-center">
                <Alert
                  color="warning"
                  icon={<PauseCircle />}
                  title={PAUSE_TITLE}
                  description={PAUSE_HINT}
                  actions={<Button size="sm" color="primary">พักสัญญา</Button>}
                />
              </Widths>
            </div>

            <div>
              <div className="font-medium mb-2">One button · top: centred on the title's line (<code>actionsAlign="top"</code>)</div>
              <Widths id="one-top">
                <Alert
                  color="info"
                  icon={<Bell />}
                  actionsAlign="top"
                  title="Turn on notifications"
                  description="Get a push notification when a payment slip arrives or a contract needs signing, even when this tab is closed. You can turn it off in your browser's site settings at any time."
                  actions={<Button size="sm" color="primary">Enable</Button>}
                />
              </Widths>
            </div>

            <div>
              <div className="font-medium mb-2">Two buttons · a column beside, a row under (default)</div>
              <Widths id="two-default">
                <Alert
                  color="warning"
                  icon={<Pencil />}
                  title="Documents need signing"
                  description="2 documents are waiting for the customer's signature."
                  actions={<>
                    <Button size="sm" color="primary">Go to signing</Button>
                    <Button size="sm" variant="outline" color="danger">Void</Button>
                  </>}
                />
              </Widths>
            </div>

            <div>
              <div className="font-medium mb-2">Two buttons · a row beside, a column under (<code>actionsSide="row" actionsUnder="column"</code>)</div>
              <Widths id="two-swapped">
                <Alert
                  color="warning"
                  icon={<Pencil />}
                  actionsSide="row"
                  actionsUnder="column"
                  title="Documents need signing"
                  description="2 documents are waiting for the customer's signature."
                  actions={<>
                    <Button size="sm" color="primary">Go to signing</Button>
                    <Button size="sm" variant="outline" color="danger">Void</Button>
                  </>}
                />
              </Widths>
            </div>

            <div>
              <div className="font-medium mb-2">Title only</div>
              <Widths id="title-only">
                <Alert
                  color="danger"
                  icon={<XCircle />}
                  title="Payment could not be confirmed."
                  actions={<Button size="sm" variant="outline">Retry</Button>}
                />
              </Widths>
            </div>

            <div>
              <div className="font-medium mb-2">With a dismiss × (<code>onDismiss</code>) · the × stays top right</div>
              {dismissed ? (
                <Button size="sm" variant="outline" onClick={() => setDismissed(false)}>Show again</Button>
              ) : (
                <Widths id="dismiss">
                  <Alert
                    color="info"
                    icon={<Info />}
                    title="A new version is ready"
                    description="Reload to get the latest fixes."
                    actions={<Button size="sm" color="primary">Reload</Button>}
                    onDismiss={() => setDismissed(true)}
                  />
                </Widths>
              )}
            </div>

            <div>
              <div className="font-medium mb-2">Hand-written markup + Tailwind on the same container (<code>@max-[22rem]/alert:</code>)</div>
              <p className="text-subtle text-sm mb-2">
                The classes lay out the same without the component. Here, under the text, the buttons share the row
                equally: <code>@max-[22rem]/alert:basis-full</code> on the actions, <code>@max-[22rem]/alert:flex-1</code> on each button.
              </p>
              <Widths id="tailwind">
                <div className="alert alert-success">
                  <CheckCircle />
                  <div className="alert-body">
                    <div className="alert-content">
                      <div className="alert-title">Repair finished</div>
                      <div className="alert-description">The device is back from the shop.</div>
                    </div>
                    <div className="alert-actions @max-[22rem]/alert:basis-full">
                      <Button size="sm" color="primary" className="@max-[22rem]/alert:flex-1">Return to customer</Button>
                      <Button size="sm" variant="outline" className="@max-[22rem]/alert:flex-1">Print</Button>
                    </div>
                  </div>
                </div>
              </Widths>
            </div>

            <div>
              <div className="font-medium mb-2">Resize me</div>
              <div data-demo="resize" className="resize-x overflow-auto border border-dashed border-line p-2" style={{ width: 480, minWidth: 220, maxWidth: '100%' }}>
                <Alert
                  color="warning"
                  icon={<Pencil />}
                  title="Documents need signing"
                  description="2 documents are waiting for the customer's signature."
                  actions={<>
                    <Button size="sm" color="primary">Go to signing</Button>
                    <Button size="sm" variant="outline" color="danger">Void</Button>
                  </>}
                  onDismiss={() => {}}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Snackbar integration */}
        <section>
          <h3 className="heading-3 mb-3">Snackbar Integration</h3>
          <p className="text-subtle mb-3">Alert content inside snackbar notifications.</p>
          <div className="flex gap-2 flex-wrap card">
            <Button variant="outline" onClick={() => addSnackbar({
              message: (
                <Alert
                  color="warning"
                  icon={<AlertTriangle size={18} />}
                  title="Payment not confirmed"
                  description="The bank did not answer in time."
                  actions={<Button size="sm" variant="outline">Retry</Button>}
                  onDismiss={() => {}}
                />
              ),
              type: 'warning',
              duration: 8000,
            })}>
              With action
            </Button>
            <Button variant="outline" onClick={() => addSnackbar({
              message: (
                <div className="alert alert-info">
                  <Info size={18} />
                  <div>
                    <div className="alert-title">Update Available</div>
                    <div className="alert-description">A new version is ready to install.</div>
                  </div>
                </div>
              ),
              type: 'info',
              duration: 5000,
            })}>
              Info
            </Button>
            <Button variant="outline" onClick={() => addSnackbar({
              message: (
                <div className="alert alert-success">
                  <CheckCircle size={18} />
                  <div>
                    <div className="alert-title">Saved</div>
                    <div className="alert-description">Your changes have been saved.</div>
                  </div>
                </div>
              ),
              type: 'success',
              duration: 5000,
            })}>
              Success
            </Button>
            <Button variant="outline" onClick={() => addSnackbar({
              message: (
                <div className="alert alert-warning">
                  <AlertTriangle size={18} />
                  <div>
                    <div className="alert-title">Caution</div>
                    <div className="alert-description">This action cannot be undone.</div>
                  </div>
                </div>
              ),
              type: 'warning',
              duration: 5000,
            })}>
              Warning
            </Button>
            <Button variant="outline" onClick={() => addSnackbar({
              message: (
                <div className="alert alert-danger">
                  <XCircle size={18} />
                  <div>
                    <div className="alert-title">Failed</div>
                    <div className="alert-description">Could not save your changes.</div>
                  </div>
                </div>
              ),
              type: 'error',
              duration: 5000,
            })}>
              Error
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
