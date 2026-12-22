// اختبار التطابق: الكود في TypeScript يجب أن يعطي نفس أرقام بايثون (الدفتر 06) لنفس الأيدي.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { features, type Pt } from './features';
import { probs, type Model } from './pose';

const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const fixture = read('./parity.fixture.json') as {
  classes: string[];
  samples: { label: string; pts: Pt[]; features: number[]; probs: number[] }[];
};
const model = read('../../public/models/pose_model.json') as Model;

describe('تطابق بايثون و TypeScript', () => {
  it('ترتيب الإيماءات في النموذج هو نفسه في الملف المرجعي', () => {
    expect(model.classes).toEqual(fixture.classes);
  });

  for (const [i, s] of fixture.samples.entries()) {
    it(`العيّنة ${i} (${s.label}): الميزات والاحتمالات متطابقة`, () => {
      const f = features(s.pts);
      expect(f).toHaveLength(s.features.length);
      f.forEach((v, k) => expect(Math.abs(v - s.features[k])).toBeLessThan(1e-6));
      const p = probs(model, f);
      p.forEach((v, k) => expect(Math.abs(v - s.probs[k])).toBeLessThan(1e-6));
    });
  }
});
