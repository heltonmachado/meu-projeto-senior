import * as svc from '../services/asset.service.js';
export async function list(req, res) { try { const r = await svc.listAssets(req.query); res.json(r); } catch (e) { res.status(500).json({ message: e.message }); } }
export async function create(req, res) {
  try {
    const { name, type, status, location, description, responsible, warranty } = req.body;
    if (!name) return res.status(400).json({ message: 'Nome obrigatorio' });
    const code = 'ATV-' + String(Date.now()).slice(-4);
    const created = await svc.createAsset({
      code,
      name,
      type: type || 'Computador',
      status: status || 'Ativo',
      location: location?.trim() || null,
      description: description?.trim() || null,
      responsible: responsible || '',
      warranty: warranty ? new Date(warranty) : null
    });
    res.status(201).json(created);
  } catch (e) { res.status(500).json({ message: e.message }); }
}
export async function update(req, res) {
  try {
    const { name, type, status, location, description, responsible, warranty, code } = req.body;
    const dados = {};
    if (name !== undefined) dados.name = name;
    if (type !== undefined) dados.type = type;
    if (status !== undefined) dados.status = status;
    if (location !== undefined) dados.location = location;
    if (description !== undefined) dados.description = description;
    if (responsible !== undefined) dados.responsible = responsible;
    if (code !== undefined) dados.code = code;
    if (warranty !== undefined) dados.warranty = warranty ? new Date(warranty) : null;
    const updated = await svc.updateAsset(req.params.id, dados);
    res.json(updated);
  } catch (e) { res.status(500).json({ message: e.message }); }
}
export async function remove(req, res) { try { await svc.deleteAsset(req.params.id); res.json({ ok: true }); } catch (e) { res.status(500).json({ message: e.message }); } }
