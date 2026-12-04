using TMPro;
using UnityEngine;

namespace QuestRoom.UI
{
    /// <summary>
    /// Menampilkan skor di papan UI. Hanya mendengarkan perubahan skor
    /// (observer) — tidak pernah mengubah skor sendiri.
    /// </summary>
    public sealed class ScoreBoardView : MonoBehaviour
    {
        [SerializeField] private Score.ScoreManager scoreManager;
        [SerializeField] private TextMeshProUGUI scoreText;
        [SerializeField] private string format = "SCORE  {0} / {1}";

        private void OnEnable()
        {
            if (scoreManager == null || scoreText == null)
            {
                Debug.LogError("[ScoreBoardView] ScoreManager / ScoreText belum di-assign.", this);
                return;
            }

            scoreManager.OnScoreChanged.AddListener(UpdateScoreText);
            UpdateScoreText(scoreManager.CurrentScore);
        }

        private void OnDisable()
        {
            if (scoreManager != null)
                scoreManager.OnScoreChanged.RemoveListener(UpdateScoreText);
        }

        private void UpdateScoreText(int score)
        {
            scoreText.text = string.Format(format, score, scoreManager.TargetScore);
        }
    }
}
