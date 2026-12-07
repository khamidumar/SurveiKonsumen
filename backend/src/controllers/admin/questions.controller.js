import * as service from '../../services/question.service.js';

export async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await service.listQuestions());
}

export async function create(req, res) {
  res.status(201).json(await service.createQuestion(req.admin, req.valid.body));
}

export async function update(req, res) {
  res.json(await service.updateQuestion(req.admin, req.params.id, req.valid.body));
}

export async function remove(req, res) {
  res.json(await service.deleteQuestion(req.admin, req.params.id));
}

export async function reorder(req, res) {
  res.json(await service.reorderQuestions(req.admin, req.valid.body.orderedIds));
}
