using UnityEngine;
using UnityEngine.Events;
using UnityEngine.XR.Interaction.Toolkit;

namespace QuestRoom.UI
{
    /// <summary>
    /// Tombol UI 3D yang bisa ditekan dengan ray controller di VR.
    /// Aksi tombol di-wire lewat UnityEvent di Inspector — script ini
    /// tidak tahu aksi apa yang dijalankan (separation of concerns).
    /// Pasang komponen ini pada GameObject tombol + Collider (trigger).
    /// </summary>
    public sealed class PanelButton : XRSimpleInteractable
    {
        [SerializeField] private UnityEvent onPressed = new UnityEvent();

        public UnityEvent OnPressed => onPressed;

        protected override void OnSelectEntered(SelectEnterEventArgs args)
        {
            base.OnSelectEntered(args);
            onPressed.Invoke();
        }
    }
}
