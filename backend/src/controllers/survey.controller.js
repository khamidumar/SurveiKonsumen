import * as service from '../services/survey.service.js';

export async function questions(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await service.getSurvey(req.respondent));
}

export async function saveAnswer(req, res) {
  res.json(await service.saveAnswer(req.respondent, req.params.questionId, req.valid.body.value));
}

export async function submit(req, res) {
  res.json(await service.submitSurvey(req.respondent));
}
