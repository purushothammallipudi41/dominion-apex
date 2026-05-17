namespace DominionApex.UI
{
    public enum SelectionType { Ground, Military, Economic }

    public interface ISelectable
    {
        SelectionType Type { get; }
        string DisplayName { get; }
        void OnSelect();
        void OnDeselect();
    }
}
