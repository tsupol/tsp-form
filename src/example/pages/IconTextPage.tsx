import { useState, type CSSProperties } from 'react';
import { IconText } from '../../components/IconText';
import { Badge } from '../../components/Badge';
import { Switch } from '../../components/Switch';
import { Phone, Smartphone, User, ExternalLink, Copy, Check, X } from 'lucide-react';
import { ExamplePageHeader } from '../ExamplePageHeader';

const sizes = ['text-xs', 'text-sm', 'text-base', 'text-lg'] as const;

// frontend-tsp-form sets these on :root; the toggle lets the page look like that app.
const appFontStyle: CSSProperties = {
  fontFamily: "'Noto Sans Thai', system-ui, sans-serif",
  ['--text-shift-y' as string]: '.06em',
};

// Copy pattern: the icon turns into a check for a moment after copying.
function useCopied() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(text);
    window.setTimeout(() => setCopied((c) => (c === text ? null : c)), 1500);
  };
  return { copied, copy };
}

export function IconTextPage() {
  const [appFont, setAppFont] = useState(true);
  const { copied, copy } = useCopied();
  const [lastClick, setLastClick] = useState('none');
  const [filter, setFilter] = useState<string | null>('สาขาเชียงใหม่');

  return (
    <div className="page-content">
      <ExamplePageHeader title="IconText" />
      <div className="grid gap-4" style={appFont ? appFontStyle : undefined}>
        <h1 className="heading-1">IconText</h1>
        <p className="text-subtle">
          An icon and its text on one line, centred like Badge, with no box. The icon is 1em, so it follows the font size.
        </p>

        <label className="flex items-center gap-2 text-sm">
          <Switch checked={appFont} onChange={(e) => setAppFont(e.target.checked)} />
          Font as in frontend-tsp-form (Noto Sans Thai, --text-shift-y .06em)
        </label>

        {/* Sizes */}
        <section>
          <h3 className="heading-3 mb-3">Sizes</h3>
          <div className="card grid gap-3">
            {sizes.map((s) => (
              <div key={s} className="grid grid-cols-[5rem_1fr] items-center">
                <span className="text-xs text-subtle">{s}</span>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <IconText className={s} startIcon={<Phone />}>085-816-2403</IconText>
                  <IconText className={s} startIcon={<Smartphone />}>AT-2604-000128-6</IconText>
                  <IconText className={s} startIcon={<User />}>ui_branch_manager_b1</IconText>
                  <IconText className={s} startIcon={<User />}>พรพิมล ชัยกุล</IconText>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Next to bigger text */}
        <section>
          <h3 className="heading-3 mb-3">Next to bigger text</h3>
          <div className="card grid gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm">พรพิมล ชัยกุล</span>
              <IconText className="text-xs text-subtle" startIcon={<Phone />}>085-816-2403</IconText>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-medium">สมชาย ใจดี</span>
              <IconText className="text-xs text-subtle" startIcon={<Smartphone />}>AT-2604-000128-6</IconText>
              <IconText className="text-xs text-subtle" startIcon={<User />}>ui_branch_manager_b1</IconText>
            </div>
            <p className="text-sm">
              In running text: call <IconText className="text-xs" startIcon={<Phone />}>085-816-2403</IconText> before the visit.
            </p>
          </div>
        </section>

        {/* Clickable icons */}
        <section>
          <h3 className="heading-3 mb-3">Clickable icons</h3>
          <div className="card grid gap-4">
            <div className="grid gap-0.5">
              <span className="text-xs text-subtle">ลูกค้า</span>
              <IconText
                className="text-base font-semibold"
                endIcon={copied === 'พรพิมล ชัยกุล' ? <Check /> : <Copy />}
                onEndIconClick={() => copy('พรพิมล ชัยกุล')}
                endIconLabel="คัดลอกชื่อ"
              >
                พรพิมล ชัยกุล
              </IconText>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <IconText
                className="text-sm"
                startIcon={<Phone />}
                onStartIconClick={() => setLastClick('call 085-816-2403')}
                startIconLabel="โทร"
                endIcon={copied === '0858162403' ? <Check /> : <Copy />}
                onEndIconClick={() => copy('0858162403')}
                endIconLabel="คัดลอกเบอร์"
              >
                085-816-2403
              </IconText>
              <IconText
                className="text-sm text-info-fg"
                endIcon={<ExternalLink />}
                onEndIconClick={() => setLastClick('open AT-2604-000128-6')}
                endIconLabel="เปิดหน้าเครื่อง"
              >
                AT-2604-000128-6
              </IconText>
              {filter && (
                <IconText
                  className="text-sm"
                  endIcon={<X />}
                  onEndIconClick={() => setFilter(null)}
                  endIconLabel="ล้างตัวกรอง"
                >
                  {filter}
                </IconText>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-subtle">Icon only</span>
              <IconText className="text-sm" startIcon={copied === 'icon-only' ? <Check /> : <Copy />} onStartIconClick={() => copy('icon-only')} startIconLabel="คัดลอก" />
              <IconText className="text-base" startIcon={<ExternalLink />} onStartIconClick={() => setLastClick('icon only: open')} startIconLabel="เปิด" />
            </div>
            <div
              className="flex max-w-md items-center justify-between gap-3 rounded border border-line p-2 cursor-pointer hover:bg-surface-elevated"
              onClick={() => setLastClick('row')}
            >
              <span className="text-sm">A clickable row</span>
              <IconText
                className="text-xs text-subtle"
                startIcon={<Phone />}
                endIcon={copied === 'row-phone' ? <Check /> : <Copy />}
                onEndIconClick={() => copy('row-phone')}
                endIconLabel="คัดลอกเบอร์"
              >
                085-816-2403
              </IconText>
            </div>
            <p className="text-xs text-subtle">
              The copy icon inside the row does not click the row. Last click: <span className="text-fg">{lastClick}</span>
            </p>
          </div>
        </section>

        {/* Colours */}
        <section>
          <h3 className="heading-3 mb-3">Colours</h3>
          <div className="card flex flex-wrap items-center gap-6">
            <IconText className="text-sm text-info-fg" startIcon={<Phone />}>085-816-2403</IconText>
            <IconText className="text-sm text-subtle" startIcon={<Smartphone />}>AT-2604-000128-6</IconText>
            <IconText className="text-sm text-info-fg" endIcon={<ExternalLink />}>ดูสัญญา</IconText>
          </div>
        </section>

        {/* Compared with Badge */}
        <section>
          <h3 className="heading-3 mb-3">Compared with an outline Badge</h3>
          <div className="card grid gap-3">
            <div className="flex flex-wrap items-center gap-6">
              <span className="w-28 text-xs text-subtle">Badge sm</span>
              <Badge size="sm" variant="outline" startIcon={<Phone />}>085-816-2403</Badge>
              <IconText className="text-[0.6875rem]" startIcon={<Phone />}>085-816-2403</IconText>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <span className="w-28 text-xs text-subtle">Badge md</span>
              <Badge variant="outline" startIcon={<Phone />}>085-816-2403</Badge>
              <IconText className="text-xs" startIcon={<Phone />}>085-816-2403</IconText>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <span className="w-28 text-xs text-subtle">Badge lg</span>
              <Badge size="lg" variant="outline" startIcon={<Phone />}>085-816-2403</Badge>
              <IconText className="text-sm" startIcon={<Phone />}>085-816-2403</IconText>
            </div>
          </div>
        </section>

        {/* Truncate */}
        <section>
          <h3 className="heading-3 mb-3">Truncate</h3>
          <div className="card grid gap-2">
            <div className="w-40 border border-dashed border-line p-1">
              <IconText truncate className="text-sm" startIcon={<User />}>ui_branch_manager_b1_very_long_name</IconText>
            </div>
            <div className="w-40 border border-dashed border-line p-1">
              <IconText truncate className="text-sm" startIcon={<User />}>พรพิมล ชัยกุล (สาขาเชียงใหม่ ถนนนิมมานเหมินท์)</IconText>
            </div>
          </div>
        </section>

        {/* Usage */}
        <section>
          <h3 className="heading-3 mb-3">Usage</h3>
          <pre className="card text-xs overflow-x-auto">{`<IconText className="text-xs text-subtle" startIcon={<Phone />}>
  085-816-2403
</IconText>

<IconText endIcon={<Copy />} onEndIconClick={copyName} endIconLabel="คัดลอกชื่อ">
  พรพิมล ชัยกุล
</IconText>

// The icon has no size prop: CSS makes it 1em.
// A clickable icon is a <button>: Tab reaches it, Enter/Space press it,
// and its click does not reach a clickable parent row.
// --icon-text-icon-size, --icon-text-gap, --icon-text-hit-pad change it.`}</pre>
        </section>
      </div>
    </div>
  );
}
