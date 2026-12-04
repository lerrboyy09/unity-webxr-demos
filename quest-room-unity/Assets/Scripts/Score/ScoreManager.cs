using UnityEngine;
using UnityEngine.Events;

namespace QuestRoom.Score
{
    /// <summary>
    /// Satu-satunya sumber kebenaran untuk skor (Single Responsibility).
    /// Tidak tahu apa-apa soal UI atau zona target — ia hanya menyimpan
    /// skor dan memberitahu pendengar saat skor berubah.
    /// </summary>
    public sealed class ScoreManager : MonoBehaviour, IScoreService
    {
        [SerializeField, Min(1)] private int targetScore = 3;

        /// <summary>Untuk wiring via Inspector (mis. ScoreBoardView).</summary>
        [SerializeField] private UnityEvent<int> onScoreChanged = new UnityEvent<int>();

        private int _score;

        public int CurrentScore => _score;
        public int TargetScore => targetScore;

        /// <summary>Untuk subscribe dari kode (mis. GameManager, audio).</summary>
        public event System.Action<int> ScoreChanged;

        public UnityEvent<int> OnScoreChanged => onScoreChanged;

        public void AddScore(int amount)
        {
            if (amount <= 0) return;
            _score = Mathf.Min(_score + amount, targetScore);
            NotifyChanged();
        }

        public void ResetScore()
        {
            _score = 0;
            NotifyChanged();
        }

        private void NotifyChanged()
        {
            ScoreChanged?.Invoke(_score);
            onScoreChanged.Invoke(_score);
        }
    }
}
