


// List of behaviors
const behaviors = [
  () => ControllaDistanza(),
];

const RightButton = (behaviourIndex:number) => {
  // State to track the current behavior index

  // Function called on button click
  const handleClick = () => {
    // Execute the current behavior
    behaviors[behaviourIndex]();
    // Update the current behavior index, resetting to 0 when reaching the end of the list
  };

  return (
    <button onClick={handleClick}>
      Click me
    </button>
  );
};

export default RightButton;

function ControllaDistanza() {
    
}
