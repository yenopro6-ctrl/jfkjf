import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Icon, Loader, Ring, useAsync, useDocumentTitle } from '../ui.jsx';

export default function QuizPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => api.quiz(id), [id, user?.id]);

  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useDocumentTitle(data?.quiz?.title || 'Quiz');

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <Loader label="Chargement du quiz…" />
        </div>
      </div>
    );
  }

  if (error) {
    const premium = error.status === 403;
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 640 }}>
          <div className="locked-panel" style={{ padding: 32 }}>
            <Icon name={premium ? 'lock' : 'book'} size={22} />
            <h2 style={{ marginTop: 12 }}>{premium ? 'Quiz Premium' : 'Quiz introuvable'}</h2>
            <p className="muted" style={{ marginTop: 8 }}>
              {premium
                ? 'Cette évaluation est réservée aux membres NOX Premium.'
                : 'Ce quiz n’existe pas ou plus.'}
            </p>
            <div className="hero__cta" style={{ justifyContent: 'center', marginTop: 18 }}>
              <Link className="btn btn--accent" to="/premium">
                Voir NOX Premium
              </Link>
              <Link className="btn btn--ghost" to="/cours">
                Catalogue
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const quiz = data.quiz;

  async function submit(event) {
    event.preventDefault();
    if (!user) {
      navigate('/connexion', { state: { from: `/quiz/${quiz.id}` } });
      return;
    }
    const missing = quiz.questions.filter((question) => answers[question.id] === undefined);
    if (missing.length > 0) {
      setNotice(`Répondez à toutes les questions (${missing.length} restante${missing.length > 1 ? 's' : ''}).`);
      return;
    }
    setNotice('');
    setSubmitting(true);
    try {
      const response = await api.submitQuiz(quiz.id, answers);
      setResult(response);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (requestError) {
      setNotice(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function restart() {
    setAnswers({});
    setResult(null);
    setNotice('');
  }

  const correctionFor = (questionId) => result?.corrections.find((entry) => entry.questionId === questionId);

  return (
    <div className="page">
      <section className="section section--tight">
        <div className="container" style={{ maxWidth: 860 }}>
          <div className="breadcrumb">
            <Link to="/cours">Catalogue</Link> <span>/</span>{' '}
            <Link to={`/cours/${quiz.courseSlug}`}>{quiz.courseTitle}</Link> <span>/</span>{' '}
            <span className="strong">{quiz.title}</span>
          </div>

          {result ? (
            <div className="quiz-shell">
              <div className="result">
                <Ring value={result.percent} />
                <div>
                  <span className={`tag ${result.passed ? 'tag--ok' : 'tag--premium'}`}>
                    {result.passed ? 'Quiz validé' : 'À retravailler'}
                  </span>
                  <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', marginTop: 12 }}>
                    {result.score} / {result.total} bonnes réponses
                  </h1>
                  <p className="muted" style={{ marginTop: 8 }}>
                    Score minimum requis : {result.passScore}% · Meilleur score enregistré :{' '}
                    {Math.max(result.percent, quiz.best?.best || 0)}%
                  </p>
                  <div className="hero__cta" style={{ marginTop: 18 }}>
                    <button type="button" className="btn" onClick={restart}>
                      Refaire le quiz
                    </button>
                    <Link className="btn btn--ghost" to={`/cours/${quiz.courseSlug}`}>
                      Retour au cours
                    </Link>
                  </div>
                </div>
              </div>

              <div className="stack" style={{ marginTop: 26 }}>
                {quiz.questions.map((question, index) => {
                  const correction = correctionFor(question.id);
                  return (
                    <div className="card" key={question.id}>
                      <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                        <span className="question__index">{index + 1}</span>
                        <div style={{ flex: 1 }}>
                          <p className="strong">{question.prompt}</p>
                          <p className="small" style={{ marginTop: 8 }}>
                            Votre réponse :{' '}
                            <span className={correction?.correct ? 'strong' : 'muted'}>
                              {correction?.given !== null && correction?.given !== undefined
                                ? question.options[correction.given]
                                : 'aucune'}
                            </span>
                          </p>
                          {!correction?.correct && (
                            <p className="small" style={{ marginTop: 4 }}>
                              Bonne réponse : <span className="strong">{question.options[correction?.correctIndex]}</span>
                            </p>
                          )}
                          {correction?.explanation && (
                            <div className="hint" style={{ marginTop: 10 }}>
                              <Icon name="spark" size={14} /> {correction.explanation}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <form className="quiz-shell" onSubmit={submit}>
              <div className="row row--between" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <span className="eyebrow">Évaluation</span>
                  <h1 style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.2rem)', marginTop: 10 }}>{quiz.title}</h1>
                  <p className="muted" style={{ marginTop: 8 }}>
                    {quiz.questions.length} questions · score minimum {quiz.passScore}%
                  </p>
                </div>
                <span className="tag tag--premium">Quiz officiel</span>
              </div>

              {!user && (
                <div className="alert alert--info" style={{ marginTop: 18 }}>
                  Vous pouvez lire les questions, mais un compte est nécessaire pour enregistrer votre score.{' '}
                  <Link className="link" to="/connexion" state={{ from: `/quiz/${quiz.id}` }}>
                    Se connecter
                  </Link>
                </div>
              )}

              <div className="stack" style={{ marginTop: 22, gap: 14 }}>
                {quiz.questions.map((question, index) => (
                  <div className="question" key={question.id}>
                    <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                      <span className="question__index">{index + 1}</span>
                      <p className="question__prompt">{question.prompt}</p>
                    </div>
                    <div className="stack" style={{ gap: 8 }}>
                      {question.options.map((option, optionIndex) => {
                        const selected = answers[question.id] === optionIndex;
                        return (
                          <label className={`option${selected ? ' active' : ''}`} key={`${question.id}-${optionIndex}`}>
                            <input
                              type="radio"
                              name={`q-${question.id}`}
                              checked={selected}
                              onChange={() => setAnswers((state) => ({ ...state, [question.id]: optionIndex }))}
                            />
                            <span className="option__key">{String.fromCharCode(65 + optionIndex)}</span>
                            <span>{option}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {notice && <div className="alert alert--error" style={{ marginTop: 16 }}>{notice}</div>}

              <div className="row row--between" style={{ marginTop: 22, flexWrap: 'wrap', gap: 12 }}>
                <Link className="link" to={`/cours/${quiz.courseSlug}`}>
                  ← Revoir les leçons
                </Link>
                <button type="submit" className="btn" disabled={submitting}>
                  {submitting ? 'Correction…' : 'Valider mes réponses'}
                  <Icon name="arrow" size={16} />
                </button>
              </div>
              <button type="button" className="link" style={{ marginTop: 14, background: 'none', border: 0 }} onClick={reload}>
                Recharger le quiz
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
