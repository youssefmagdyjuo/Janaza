import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from '../app.js';
import { MemoryRepository } from '../repositories/memoryRepository.js';
import { computeExpiresAt } from '../utils/expiry.js';

async function run() {
  const repo = new MemoryRepository();
  const app = createApp(repo);
  const server = app.listen(0);
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health check
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.status, 'ok');

    // 2. Seeded Alexandria mosques & active funerals (auto-excluding expired seed)
    const mosquesRes = await fetch(`${baseUrl}/api/mosques?cityId=alexandria`).then((r) =>
      r.json()
    );
    assert.ok(mosquesRes.mosques.length >= 12, 'Expected Alexandria seeded mosques');

    const activeRes = await fetch(`${baseUrl}/api/funerals?cityId=alexandria`).then((r) =>
      r.json()
    );
    assert.ok(activeRes.notices.length >= 4);
    assert.equal(
      activeRes.notices.some((n: { id: string }) => n.id === 'fn_seed_expired_1'),
      false,
      'Expired notice must be excluded from active feed'
    );
    // Verify private infoSource is stripped from public responses
    for (const notice of activeRes.notices) {
      assert.equal('infoSource' in notice, false, 'infoSource must never leak publicly');
    }

    // 3. Register + login unified user
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: 'أحمد الإسكندراني',
        email: 'ahmed@janaza.test',
        password: 'password123',
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    const token: string = regData.token;
    assert.equal(regData.user.role, 'user');

    // 4. Create funeral with custom pending_mosque + burial time -> verify auto-expiry (burial + 2h)
    const prayerDate = new Date(Date.now() + 2 * 3600_000);
    const burialDate = new Date(Date.now() + 3 * 3600_000);
    const expectedExpiry = computeExpiresAt(prayerDate, burialDate).toISOString();

    const createRes = await fetch(`${baseUrl}/api/funerals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        isNameHidden: true,
        deceasedType: 'female',
        cityId: 'alexandria',
        prayerTime: prayerDate.toISOString(),
        prayerSlot: 'asr',
        customMosqueName: 'مسجد الرحمة الجديد',
        customMosqueAddress: 'سموحة، الإسكندرية',
        customMosqueCoords: { latitude: 31.215, longitude: 29.946 },
        burialTime: burialDate.toISOString(),
        cemeteryName: 'مدافن المنارة',
        infoSource: 'العائلة',
        notes: 'رحمها الله وأسكنها فسيح جناته',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.createdMosque.status, 'pending_mosque');
    assert.equal(created.notice.mosqueStatus, 'pending_mosque');
    assert.equal(created.notice.isNameHidden, true);
    assert.equal(created.notice.deceasedName, undefined);
    assert.equal(created.notice.expiresAt, expectedExpiry);
    assert.equal('infoSource' in created.notice, false);

    // 5. Soft duplicate check detects active notice at same mosque within ±90 minutes
    const dupRes = await fetch(
      `${baseUrl}/api/funerals/check-duplicate?mosqueId=${encodeURIComponent(
        created.notice.mosqueId
      )}&prayerTime=${encodeURIComponent(
        new Date(prayerDate.getTime() + 20 * 60_000).toISOString()
      )}`
    ).then((r) => r.json());
    assert.equal(dupRes.hasPotentialDuplicate, true);
    assert.equal(dupRes.matchingNotices[0].id, created.notice.id);

    // 6. Claim & report existing notice + verify moderator endpoint blocked for normal user
    const claimRes = await fetch(
      `${baseUrl}/api/funerals/${created.notice.id}/claim`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ relationship: 'ابن المتوفاة' }),
      }
    );
    assert.equal(claimRes.status, 201);

    const reportRes = await fetch(
      `${baseUrl}/api/funerals/${created.notice.id}/report`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: 'duplicate' }),
      }
    );
    assert.equal(reportRes.status, 201);

    const modRes = await fetch(`${baseUrl}/api/moderation/reports`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(modRes.status, 403, 'Normal user must not access moderator reports');

    // 7. Soft delete notice -> visible in /funerals/mine as deleted, hidden from /funerals
    const delNoticeRes = await fetch(
      `${baseUrl}/api/funerals/${created.notice.id}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    assert.equal(delNoticeRes.status, 200);
    const mineRes = await fetch(`${baseUrl}/api/funerals/mine`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((r) => r.json());
    assert.equal(mineRes.notices[0].status, 'deleted');

    // 8. Account deletion
    const delAccountRes = await fetch(`${baseUrl}/api/auth/account`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(delAccountRes.status, 200);

    console.log('All Janaza backend API integration tests passed.');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
