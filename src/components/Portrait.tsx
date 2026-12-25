import Image from "next/image";

/** Ali, held in the focus corners of a viewfinder. */
export default function Portrait() {
  return (
    <div className="portrait">
      <div>
        <Image src="/images/ali-awan-portrait.jpg" alt="Muhammad Ali Awan in a dark suit and sunglasses, looking to one side" width={1200} height={1500} sizes="(max-width: 860px) 90vw, 520px" />
      </div>
      <i /><i /><i /><i />
    </div>
  );
}
